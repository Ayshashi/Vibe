from django.urls import path
from . import views

urlpatterns = [
    path('',             views.posts_list),    # GET all / POST create
    path('feed/',        views.posts_feed),    # GET following feed
    path('<int:post_id>/',        views.post_detail),  # GET / DELETE
    path('<int:post_id>/like/',   views.like_post),    # POST toggle like
    path('<int:post_id>/likes/',     views.post_likes),
]