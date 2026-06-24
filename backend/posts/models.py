from django.db import models
from django.contrib.auth.models import User


class Post(models.Model):
    author     = models.ForeignKey(User, on_delete=models.CASCADE, related_name='posts')
    content    = models.TextField(blank=True, default='')
    image      = models.ImageField(upload_to='posts/', blank=True, null=True)
    likes      = models.ManyToManyField(User, related_name='liked_posts', blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']   # newest first

    def __str__(self):
        return f'{self.author.username}: {self.content[:40]}'


class Comment(models.Model):
    post       = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    author     = models.ForeignKey(User, on_delete=models.CASCADE, related_name='comments')
    content    = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']    # oldest first in comment threads

    def __str__(self):
        return f'{self.author.username} on post {self.post.id}: {self.content[:30]}'