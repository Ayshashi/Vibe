from django.urls import path
from . import views

urlpatterns = [
    # static paths first so they aren't swallowed by <int:user_id>
    path('me/',                 views.update_profile),       # PATCH /api/users/me/
    path('search/',             views.search_users),         # GET  /api/users/search/?q=...

    # stories
    path('stories/',            views.stories_feed),         # GET / POST /api/users/stories/
    path('stories/<int:story_id>/', views.delete_story),     # DELETE /api/users/stories/<id>/

    # profile + follow
    path('<int:user_id>/',            views.get_profile),         # GET  /api/users/<id>/
    path('<int:user_id>/follow/',     views.follow_user),         # POST /api/users/<id>/follow/
    path('<int:user_id>/unfollow/',   views.unfollow_user),       # POST /api/users/<id>/unfollow/
    path('<int:user_id>/followers/',  views.followers_list),      # GET  /api/users/<id>/followers/
    path('<int:user_id>/following/',  views.following_list),      # GET  /api/users/<id>/following/
    path('<int:user_id>/stories/',    views.user_stories),        # GET  /api/users/<id>/stories/
    path('stories/<int:story_id>/viewers/', views.story_viewers),
    path('stories/<int:story_id>/view/', views.mark_story_viewed),
    path('<int:user_id>/remove-follower/', views.remove_follower), # POST /api/users/<id>/remove-follower/
]