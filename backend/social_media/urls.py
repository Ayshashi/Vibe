from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('users.urls_auth')),
    path('api/users/', include('users.urls')),
    path('api/posts/', include('posts.urls_posts')),
    path('api/comments/', include('posts.urls_comments')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)