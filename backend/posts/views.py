from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from users.models import Follow
from .models import Post, Comment
from .serializers import PostSerializer, CommentSerializer


# ═══════════════════════════════════════════════════════════
#  POSTS
# ═══════════════════════════════════════════════════════════

# ── GET /api/posts/          — all posts (with ?author=id filter)
# ── POST /api/posts/         — create a post
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def posts_list(request):
    if request.method == 'GET':
        qs = Post.objects.select_related('author').prefetch_related('likes', 'comments')

        author_id = request.query_params.get('author')
        if author_id:
            qs = qs.filter(author__id=author_id)

        serializer = PostSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)

    # POST — create
    serializer = PostSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        serializer.save(author=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ── GET /api/posts/feed/   — posts from people I follow
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def posts_feed(request):
    following_ids = Follow.objects.filter(
        follower=request.user
    ).values_list('following_id', flat=True)

    qs = Post.objects.filter(
        author_id__in=following_ids
    ).select_related('author').prefetch_related('likes', 'comments')

    serializer = PostSerializer(qs, many=True, context={'request': request})
    return Response(serializer.data)


# ── GET  /api/posts/<id>/   — single post
# ── DELETE /api/posts/<id>/ — delete own post
@api_view(['GET', 'DELETE'])
@permission_classes([IsAuthenticated])
def post_detail(request, post_id):
    try:
        post = Post.objects.select_related('author').prefetch_related('likes', 'comments').get(id=post_id)
    except Post.DoesNotExist:
        return Response({'detail': 'Post not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(PostSerializer(post, context={'request': request}).data)

    # DELETE — only the author can delete
    if post.author != request.user:
        return Response({'detail': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)
    post.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# ── POST /api/posts/<id>/like/  — toggle like
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def like_post(request, post_id):
    try:
        post = Post.objects.get(id=post_id)
    except Post.DoesNotExist:
        return Response({'detail': 'Post not found.'}, status=status.HTTP_404_NOT_FOUND)

    if post.likes.filter(id=request.user.id).exists():
        post.likes.remove(request.user)
        liked = False
    else:
        post.likes.add(request.user)
        liked = True

    return Response({'liked': liked, 'likes_count': post.likes.count()})


# ═══════════════════════════════════════════════════════════
#  COMMENTS
# ═══════════════════════════════════════════════════════════

# ── GET /api/comments/?post=<id>  — all comments for a post
# ── POST /api/comments/           — create a comment
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def comments_list(request):
    if request.method == 'GET':
        post_id = request.query_params.get('post')
        if not post_id:
            return Response({'detail': 'post query param is required.'}, status=status.HTTP_400_BAD_REQUEST)
        comments = Comment.objects.filter(post__id=post_id).select_related('author', 'author__profile')
        return Response(CommentSerializer(comments, many=True, context={'request': request}).data)

    # POST — create
    serializer = CommentSerializer(data=request.data)
    if serializer.is_valid():
        # make sure the post exists
        post_id = request.data.get('post')
        try:
            Post.objects.get(id=post_id)
        except Post.DoesNotExist:
            return Response({'detail': 'Post not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer.save(author=request.user)
        comment = Comment.objects.select_related('author', 'author__profile').get(id=serializer.instance.id)
        return Response(CommentSerializer(comment, context={'request': request}).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ── DELETE /api/comments/<id>/  — delete own comment
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def comment_detail(request, comment_id):
    try:
        comment = Comment.objects.get(id=comment_id)
    except Comment.DoesNotExist:
        return Response({'detail': 'Comment not found.'}, status=status.HTTP_404_NOT_FOUND)

    if comment.author != request.user:
        return Response({'detail': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)

    comment.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
# ── GET /api/posts/<id>/likes/  — list users who liked a post
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def post_likes(request, post_id):
    try:
        post = Post.objects.prefetch_related('likes').get(id=post_id)
    except Post.DoesNotExist:
        return Response({'detail': 'Post not found.'}, status=status.HTTP_404_NOT_FOUND)

    from users.serializers import UserSearchSerializer
    users = post.likes.select_related('profile').all()
    serializer = UserSearchSerializer(users, many=True, context={'request': request})
    return Response(serializer.data)