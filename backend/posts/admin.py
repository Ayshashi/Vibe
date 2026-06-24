from django.contrib import admin
from .models import Post, Comment

@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display  = ['author', 'content', 'created_at']
    search_fields = ['author__username', 'content']
    list_filter   = ['created_at']

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display  = ['author', 'post', 'content', 'created_at']
    search_fields = ['author__username', 'content']