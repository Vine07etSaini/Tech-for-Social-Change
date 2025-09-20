from django.urls import path
from .views import Profile, Login, AgenticLessonAPIView, ChatSessionView, ChatMessageView, FollowActionPlanView, ActionManagementView, AllFollowedPlansView

urlpatterns = [
    path('profile/', Profile.as_view(), name='profile'),
    path('login/', Login.as_view(), name='login'),
    path('agentic-lesson/', AgenticLessonAPIView.as_view(), name='agentic-lesson'),
    path('agentic-lesson/<uuid:chat_id>', AgenticLessonAPIView.as_view(), name='get-agentic-lesson'),
    path('chat/', ChatSessionView.as_view(), name='chat-session'),
    path('chat/<uuid:chat_id>/', ChatSessionView.as_view(), name='chat-session-detail'),
    path('chat/<uuid:chat_id>/message/', ChatMessageView.as_view(), name='chat-message'),
    path('follow-plan/', FollowActionPlanView.as_view(), name='follow-plan'),
    path('actions/', ActionManagementView.as_view(), name='actions'),
    path('all-followed-plans/', AllFollowedPlansView.as_view(), name='all-followed-plans'),
]