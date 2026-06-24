from rest_framework import serializers
from .models import Post, Comment
from users.serializers import AuthorSerializer


class CommentSerializer(serializers.ModelSerializer):
    author = AuthorSerializer(read_only=True)

    class Meta:
        model  = Comment
        fields = ['id', 'post', 'author', 'content', 'created_at']
        read_only_fields = ['author', 'created_at']


class PostSerializer(serializers.ModelSerializer):
    author         = AuthorSerializer(read_only=True)
    likes_count    = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    liked_by_user  = serializers.SerializerMethodField()

    class Meta:
        model  = Post
        fields = [
            'id', 'author', 'content','image',
            'likes_count', 'comments_count', 'liked_by_user',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['author', 'created_at', 'updated_at']

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_comments_count(self, obj):
        return obj.comments.count()

    def get_liked_by_user(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.likes.filter(id=request.user.id).exists()
    def validate(self, data):
        if not data.get('content', '').strip() and not data.get('image'):
            raise serializers.ValidationError('A post needs text or an image.')
        return data