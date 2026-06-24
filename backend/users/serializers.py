from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.authtoken.models import Token

from .models import Profile, Follow, Story


# ── Minimal author info embedded in posts/comments ────────
class AuthorSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()

    class Meta:
        model  = User
        fields = ['id', 'username', 'avatar']

    def get_avatar(self, obj):
        try:
            avatar = obj.profile.avatar
        except Profile.DoesNotExist:
            return None
        if not avatar:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(avatar.url) if request else avatar.url


# ── User search / followers / following list rows ─────────
# Same as AuthorSerializer, plus whether the requesting user follows them.
class UserSearchSerializer(AuthorSerializer):
    is_following = serializers.SerializerMethodField()

    class Meta(AuthorSerializer.Meta):
        fields = AuthorSerializer.Meta.fields + ['is_following']

    def get_is_following(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return Follow.objects.filter(follower=request.user, following=obj).exists()


# ── Full user profile ─────────────────────────────────────
class ProfileSerializer(serializers.ModelSerializer):
    id              = serializers.IntegerField(source='user.id', read_only=True)
    username        = serializers.CharField(source='user.username', read_only=True)
    email           = serializers.EmailField(source='user.email', read_only=True)
    avatar          = serializers.SerializerMethodField()
    posts_count     = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    is_following    = serializers.SerializerMethodField()

    class Meta:
        model  = Profile
        fields = [
            'id', 'username', 'email', 'bio', 'avatar',
            'posts_count', 'followers_count', 'following_count',
            'is_following', 'created_at',
        ]

    def get_posts_count(self, obj):
        return obj.user.posts.count()

    def get_followers_count(self, obj):
        return obj.user.followers_set.count()

    def get_following_count(self, obj):
        return obj.user.following_set.count()

    def get_is_following(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return Follow.objects.filter(
            follower=request.user, following=obj.user
        ).exists()
    def get_avatar(self, obj):
        if not obj.avatar:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(obj.avatar.url) if request else obj.avatar.url

# ── Register ──────────────────────────────────────────────
class RegisterSerializer(serializers.ModelSerializer):
    password  = serializers.CharField(write_only=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model  = User
        fields = ['username', 'email', 'password', 'password2']

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})
        return data

    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        Profile.objects.create(user=user)        # auto-create profile
        Token.objects.create(user=user)          # auto-create token
        return user


# ── Update bio/avatar/username ─────────────────────────────
class UpdateProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', required=False, max_length=150)

    class Meta:
        model  = Profile
        fields = ['bio', 'avatar', 'username']

    def validate_username(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError('Username cannot be empty.')
        qs = User.objects.filter(username__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.user.pk)
        if qs.exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', None)
        if user_data and 'username' in user_data:
            instance.user.username = user_data['username']
            instance.user.save(update_fields=['username'])
        return super().update(instance, validated_data)


# ── Stories ────────────────────────────────────────────────
class StorySerializer(serializers.ModelSerializer):
    author      = AuthorSerializer(read_only=True)
    views_count = serializers.SerializerMethodField()
    viewers     = serializers.SerializerMethodField()
    is_viewed   = serializers.SerializerMethodField()   # ← for gray ring

    class Meta:
        model  = Story
        fields = ['id', 'author', 'image', 'text', 'bg_color',
                  'created_at', 'expires_at',
                  'views_count', 'viewers', 'is_viewed']
        read_only_fields = ['author', 'created_at', 'expires_at']

    def get_views_count(self, obj):
        return obj.views.count()

    def get_viewers(self, obj):
        """Only the story author should see the full viewer list."""
        request = self.context.get('request')
        if not request or request.user != obj.author:
            return []
        return [
            {'id': v.viewer.id, 'username': v.viewer.username}
            for v in obj.views.select_related('viewer').order_by('-viewed_at')
        ]

    def get_is_viewed(self, obj):
        """True if the requesting user has already seen this story."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.views.filter(viewer=request.user).exists()

    def validate(self, data):
        image = data.get('image')
        text  = (data.get('text') or '').strip()
        if not image and not text:
            raise serializers.ValidationError('A story needs an image, text, or both.')
        return data