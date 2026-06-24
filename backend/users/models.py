from datetime import timedelta

from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


class Profile(models.Model):
    """Extends the built-in User with bio and avatar."""
    user    = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    bio     = models.TextField(blank=True, default='')
    avatar  = models.ImageField(upload_to='avatars/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Profile of {self.user.username}'


class Follow(models.Model):
    """follower → following relationship."""
    follower  = models.ForeignKey(User, on_delete=models.CASCADE, related_name='following_set')
    following = models.ForeignKey(User, on_delete=models.CASCADE, related_name='followers_set')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('follower', 'following')   # no duplicate follows

    def __str__(self):
        return f'{self.follower.username} → {self.following.username}'


class Story(models.Model):
    """A 24-hour, auto-expiring story. Can hold an image, text, or both."""
    author     = models.ForeignKey(User, on_delete=models.CASCADE, related_name='stories')
    image      = models.ImageField(upload_to='stories/', blank=True, null=True)
    bg_color = models.CharField(max_length=20, blank=True, default='#405DE6')
    text       = models.CharField(max_length=500, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.expires_at:
            self.expires_at = timezone.now() + timedelta(hours=24)
        super().save(*args, **kwargs)

    @property
    def is_expired(self):
        return timezone.now() >= self.expires_at

    def __str__(self):
        return f'Story by {self.author.username} (expires {self.expires_at})'
    
class StoryView(models.Model):
    """Tracks who has viewed a story."""
    story  = models.ForeignKey(Story, on_delete=models.CASCADE, related_name='views')
    viewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='story_views')
    viewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('story', 'viewer')   # one view record per user per story

    def __str__(self):
        return f'{self.viewer.username} viewed story {self.story.id}'