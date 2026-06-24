from django.urls import path
from . import views

urlpatterns = [
    path('',                       views.comments_list),    # GET ?post=id / POST create
    path('<int:comment_id>/',      views.comment_detail),   # DELETE
]