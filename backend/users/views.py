from datetime import timedelta

from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token

from .models import Profile, Follow, Story, StoryView
from .serializers import (
    RegisterSerializer, ProfileSerializer, UpdateProfileSerializer,
    UserSearchSerializer, StorySerializer,
)


# ── POST /api/auth/register/ ──────────────────────────────
@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        token = Token.objects.get(user=user)
        return Response({
            'token': token.key,
            'user': {'id': user.id, 'username': user.username, 'email': user.email},
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ── POST /api/auth/login/ ─────────────────────────────────
@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    identifier = request.data.get('username', '').strip()   # field name stays the same
    password   = request.data.get('password', '')

    # If it looks like an email, resolve to username first
    if '@' in identifier:
        try:
            identifier = User.objects.get(email__iexact=identifier).username
        except User.DoesNotExist:
            return Response(
                {'detail': 'Invalid email or password.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

    user = authenticate(username=identifier, password=password)
    if not user:
        return Response(
            {'detail': 'Invalid username or password.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        'token': token.key,
        'user': {'id': user.id, 'username': user.username, 'email': user.email},
    })

# ── POST /api/auth/logout/ ────────────────────────────────
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout(request):
    request.user.auth_token.delete()
    return Response({'detail': 'Logged out.'})


# ── GET /api/users/<id>/ ──────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_profile(request, user_id):
    try:
        profile = Profile.objects.select_related('user').get(user__id=user_id)
    except Profile.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    serializer = ProfileSerializer(profile, context={'request': request})
    return Response(serializer.data)


# ── PATCH /api/users/me/ ──────────────────────────────────
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_profile(request):
    profile = request.user.profile
    serializer = UpdateProfileSerializer(profile, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(ProfileSerializer(profile, context={'request': request}).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ── POST /api/users/<id>/follow/ ─────────────────────────
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def follow_user(request, user_id):
    if request.user.id == user_id:
        return Response({'detail': 'You cannot follow yourself.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    Follow.objects.get_or_create(follower=request.user, following=target)
    return Response({
        'is_following':    True,
        'followers_count': target.followers_set.count(),
    })


# ── POST /api/users/<id>/unfollow/ ───────────────────────
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def unfollow_user(request, user_id):
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    Follow.objects.filter(follower=request.user, following=target).delete()
    return Response({
        'is_following':    False,
        'followers_count': target.followers_set.count(),
    })


# ═══════════════════════════════════════════════════════════
#  SEARCH
# ═══════════════════════════════════════════════════════════

# ── GET /api/users/search/?q=<text> ───────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_users(request):
    query = request.query_params.get('q', '').strip()

    if not query:
        users = (
            User.objects.exclude(id=request.user.id)
            .filter(is_superuser=False)
            .select_related('profile')[:20]
        )
    else:
        users = (
            User.objects.filter(username__icontains=query)
            .exclude(id=request.user.id)
            .select_related('profile')[:20]
        )

    serializer = UserSearchSerializer(users, many=True, context={'request': request})
    return Response(serializer.data)

# ═══════════════════════════════════════════════════════════
#  FOLLOWERS / FOLLOWING LISTS
# ═══════════════════════════════════════════════════════════

# ── GET /api/users/<id>/followers/  — who follows this user
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def followers_list(request, user_id):
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    follower_ids = Follow.objects.filter(following=target).values_list('follower_id', flat=True)
    users = User.objects.filter(id__in=follower_ids).select_related('profile')
    serializer = UserSearchSerializer(users, many=True, context={'request': request})
    return Response(serializer.data)


# ── GET /api/users/<id>/following/  — who this user follows
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def following_list(request, user_id):
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    following_ids = Follow.objects.filter(follower=target).values_list('following_id', flat=True)
    users = User.objects.filter(id__in=following_ids).select_related('profile')
    serializer = UserSearchSerializer(users, many=True, context={'request': request})
    return Response(serializer.data)


# ═══════════════════════════════════════════════════════════
#  STORIES
# ═══════════════════════════════════════════════════════════

# ── GET /api/users/stories/   — feed: active stories from people I follow (+ my own)
# ── POST /api/users/stories/  — create a story (expires in 24h)
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def stories_feed(request):
    # lazily clear out anything that's expired
    Story.objects.filter(expires_at__lte=timezone.now()).delete()

    if request.method == 'GET':
        following_ids = Follow.objects.filter(follower=request.user).values_list('following_id', flat=True)
        author_ids = list(following_ids) + [request.user.id]

        stories = (
            Story.objects.filter(author_id__in=author_ids)
            .select_related('author')
            .order_by('author_id', '-created_at')
        )
        
        serializer = StorySerializer(stories, many=True, context={'request': request})
        return Response(serializer.data)

    # POST — create
    serializer = StorySerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save(author=request.user, expires_at=timezone.now() + timedelta(hours=24))
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ── GET /api/users/<id>/stories/  — one user's active stories (followers-only)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_stories(request, user_id):
    Story.objects.filter(expires_at__lte=timezone.now()).delete()

    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    if target.id != request.user.id:
        is_follower = Follow.objects.filter(follower=request.user, following=target).exists()
        if not is_follower:
            return Response(
                {'detail': 'You must follow this user to view their stories.'},
                status=status.HTTP_403_FORBIDDEN,
            )

    stories = target.stories.all()

    # Record view for each story (skip author's own stories)
    for story in stories:
        if story.author != request.user:
            StoryView.objects.get_or_create(story=story, viewer=request.user)

    serializer = StorySerializer(stories, many=True, context={'request': request})
    return Response(serializer.data)

# ── POST /api/users/stories/<id>/view/  — mark a story as viewed
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_story_viewed(request, story_id):
    try:
        story = Story.objects.get(id=story_id)
    except Story.DoesNotExist:
        return Response({'detail': 'Story not found.'}, status=status.HTTP_404_NOT_FOUND)

    if story.author != request.user:   # don't record your own views
        StoryView.objects.get_or_create(story=story, viewer=request.user)

    return Response({'detail': 'ok'})
# ── DELETE /api/users/stories/<id>/  — delete your own story
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_story(request, story_id):
    try:
        story = Story.objects.get(id=story_id)
    except Story.DoesNotExist:
        return Response({'detail': 'Story not found.'}, status=status.HTTP_404_NOT_FOUND)

    if story.author != request.user:
        return Response({'detail': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)

    story.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)

# ── GET /api/users/stories/<id>/viewers/  — who viewed my story
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def story_viewers(request, story_id):
    try:
        story = Story.objects.get(id=story_id)
    except Story.DoesNotExist:
        return Response({'detail': 'Story not found.'}, status=status.HTTP_404_NOT_FOUND)

    if story.author != request.user:
        return Response({'detail': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)

    viewers = StoryView.objects.filter(story=story).select_related('viewer').order_by('-viewed_at')
    data = [{'id': v.viewer.id, 'username': v.viewer.username, 'viewed_at': v.viewed_at} for v in viewers]
    return Response({'views_count': len(data), 'viewers': data})
# ── POST /api/users/<id>/remove-follower/  — remove someone from your followers
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def remove_follower(request, user_id):
    try:
        follower = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    Follow.objects.filter(follower=follower, following=request.user).delete()
    return Response({
        'removed': True,
        'followers_count': request.user.followers_set.count(),
    })