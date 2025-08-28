from django.contrib import admin
from django.urls import path, include, re_path
from socialapp.admin import admin_site
from rest_framework.routers import DefaultRouter
from . import views
from django.urls import path
from .views import ResetPasswordExpirationView, statistics_view

r=DefaultRouter()
# r.register('groups',views.CommentViewSet, basename='comment' )

r.register('posts',views.PostViewSet, basename='post' )
r.register('notifications',views.NotificationViewSet, basename='notification' )
r.register('users',views.UserViewSet, basename='user' )
r.register('comments',views.CommentViewSet, basename='comment' )
r.register('likes',views.LikeViewSet, basename='like' )
r.register('hahas',views.HahaViewSet, basename='haha' )
r.register('hearts',views.HeartViewSet, basename='heart' )
r.register('postsurveys',views.PostSurveyViewSet, basename='postsurvey' )


urlpatterns = [

    path('', include(r.urls)),
    path('reset-password-expiration/', ResetPasswordExpirationView.as_view(), name='reset-password-expiration'),
    path('statistics/', statistics_view, name='statistics'),

]