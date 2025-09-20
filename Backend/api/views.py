# tutor/api_views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework import status
from .agent import agent_app
from rest_framework_simplejwt.tokens import RefreshToken
from .models import UserProfile, EcoPlan
from django.contrib.auth.models import User


class Profile(APIView):
    """
    POST /api/create-profile/
    Body: { "name": "John", "email": "john@example.com", "ageGroup": "25-35", "gender": "male", "lifestyle": "active", "lifestyleSummary": "summary", "location": "Delhi" }
    Returns: { "ok": true, "access_token": "token" }
    """
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        name = request.data.get("name")
        email = request.data.get("email")
        age_group = request.data.get("ageGroup")
        gender = request.data.get("gender")
        lifestyle = request.data.get("lifestyle")
        lifestyle_summary = request.data.get("lifestyleSummary", '')
        location = request.data.get("location")
        
        if not email:
            return Response({"success": False, "error": "email_required"}, status=status.HTTP_400_BAD_REQUEST)

        # Create or get user first
        user, _ = User.objects.get_or_create(username=email, defaults={'email': email})
        
        # Create or update UserProfile
        profile, created = UserProfile.objects.get_or_create(
            email=email,
            defaults={
                'user': user,
                'name': name,
                'location_name': location,
                'age_group': age_group,
                'gender': gender,
                'lifestyle': lifestyle,
                'lifestyle_summary': lifestyle_summary
            }
        )
        
        if not created:
            # Update existing profile
            profile.name = name
            profile.location_name = location
            profile.age_group = age_group
            profile.gender = gender
            profile.lifestyle = lifestyle
            profile.lifestyle_summary = lifestyle_summary
            profile.save()
        
        # Generate access token using RefreshToken
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)

        return Response({"success": True, "access_token": access_token}, status=200)
    
    def get(self, request, *args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return Response({"ok": False, "error": "token_required"}, status=status.HTTP_401_UNAUTHORIZED)
    
        token = auth_header.split(' ')[1]
        
        try:
            from rest_framework_simplejwt.tokens import UntypedToken
            untyped_token = UntypedToken(token)
            user_id = untyped_token['user_id']
            user = User.objects.get(id=user_id)
            profile = user.profile
            return Response({
                "ok": True,
                "profile": {
                    "name": profile.name,
                    "email":profile.email,
                    "location": profile.location_name,
                    "ageGroup": profile.age_group,
                    "gender": profile.gender,
                    "lifestyle": profile.lifestyle,
                    "lifestyleSummary": profile.lifestyle_summary
                }
            }, status=200)
        except Exception as e:
            return Response({"ok": False, "error": "invalid_token"}, status=status.HTTP_401_UNAUTHORIZED)

class Login(APIView):
    """
    POST /api/login/
    Body: { "email": "john@example.com" }
    Returns: { "ok": true, "access_token": "token" }
    """
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        
        email = request.data.get("email")

        if not email:
            return Response({"success": False, "error": "email_required"}, status=status.HTTP_400_BAD_REQUEST)
        # Create or get user first
        try:
            user = User.objects.get(username=email)
        except User.DoesNotExist:
            return Response({"success": False, "error": "user_not_found"}, status=status.HTTP_404_NOT_FOUND)
      
        # Generate access token using RefreshToken
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)

        return Response({"success": True, "access_token": access_token}, status=200)

class AgenticLessonAPIView(APIView):
    """
    POST /api/agentic-lesson/
    Body: { "message": "Can you explain astronomy in Delhi tomorrow?", "chat_id": "optional" }
    GET /api/agentic-lesson/?chat_id=<id>
    Returns: decision, parsed data, draft, final lesson.
    """
    permission_classes = [IsAuthenticated] 

    def post(self, request, *args, **kwargs):
        message = (request.data.get("message") or "").strip()
        chat_id = request.data.get("chat_id")
        
        if not message:
            return Response({"ok": False, "error": "empty_message"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            profile = request.user.profile
            profile_dict = {
                "name": profile.name,
                "email": profile.email,
                "location_name": profile.location_name,
                "age_group": profile.age_group,
                "gender": profile.gender,
                "lifestyle": profile.lifestyle,
                "lifestyle_summary": profile.lifestyle_summary
            }
            print("Data :",{"user_message": message, "profile": profile_dict})
            state = agent_app.invoke({"user_message": message, "profile": profile_dict})
            
            if chat_id:
                # Update existing chat
                chat = EcoPlan.objects.get(id=chat_id, profile=profile)
                messages = chat.context_snapshot.get("messages", [])
                messages.append({"role": "user", "content": message})
                messages.append({"role": "assistant", "content": {
                    "decision": state.get("decision"),
                    "parsed": state.get("parsed"),
                    "plan": state.get("plan"),
                    "weather_summary": state.get("weather_summary")
                }})
                
                title = chat.context_snapshot.get("title", "New Chat")
                if title in ["New Chat", "New Lesson"] and len(messages) == 2:
                    title = message[:50] + "..." if len(message) > 50 else message
                
                chat.context_snapshot = {"title": title, "messages": messages}
                chat.save()
            else:
                # Create new chat
                title = message[:50] + "..." if len(message) > 50 else message
                chat = EcoPlan.objects.create(
                    profile=profile,
                    context_snapshot={
                        "title": title,
                        "messages": [
                            {"role": "user", "content": message},
                            {"role": "assistant", "content": {
                                "decision": state.get("decision"),
                                "parsed": state.get("parsed"),
                                "plan": state.get("plan"),
                                "weather_summary": state.get("weather_summary")
                                
                            }}
                        ]
                    },
                    status="generated",
                )
                
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({
            "ok": True,
            "chat_id": str(chat.id),
            "decision": state.get("decision"),
            "parsed": state.get("parsed"),
            "plan": state.get("plan"),
            "weather_summary": state.get("weather_summary")
        }, status=200)
    
    def get(self, request, *args, **kwargs):
        chat_id = request.query_params.get("chat_id")
        
        if not chat_id:
            return Response({"ok": False, "error": "chat_id_required"}, status=400)
        
        try:
            profile = request.user.profile
            chat = EcoPlan.objects.get(id=chat_id, profile=profile)
            
            return Response({
                "ok": True,
                "chat_id": str(chat.id),
                "title": chat.context_snapshot.get("title", "New Chat"),
                "messages": chat.context_snapshot.get("messages", []),
                "created_at": chat.created_at
            }, status=200)
        except EcoPlan.DoesNotExist:
            return Response({"ok": False, "error": "chat_not_found"}, status=404)
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=400)

class ChatSessionView(APIView):
    """
    POST /api/chat/ - Create new chat session
    GET /api/chat/ - Get all chat sessions for user  
    DELETE /api/chat/<id>/ - Delete specific chat session
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        try:
            profile = request.user.profile
            title = request.data.get("title", "New Lesson")
            
            from .models import EcoPlan
            chat = EcoPlan.objects.create(
                profile=profile,
                context_snapshot={"title": title, "messages": []},
                status="generated",
            )
            
            return Response({
                "ok": True,
                "chat": {
                    "chat_id": str(chat.id),
                    "title": title,
                    "created_at": chat.created_at
                }
            }, status=201)
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=400)

    def get(self, request, *args, **kwargs):
        try:
            profile = request.user.profile
            from .models import EcoPlan
            chats = EcoPlan.objects.filter(profile=profile).order_by('-created_at')
            
            return Response({
                "ok": True,
                "chats": [{
                    "id": str(chat.id),
                    "title": chat.context_snapshot.get("title", "New Chat"),
                    "created_at": chat.created_at,
                    "message_count": len(chat.context_snapshot.get("messages", []))
                } for chat in chats]
            }, status=200)
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=400)

    def delete(self, request, chat_id, *args, **kwargs):
        try:
            profile = request.user.profile
            chat = EcoPlan.objects.get(id=chat_id, profile=profile)
            chat.delete()     
            return Response({"ok": True}, status=200)
        except EcoPlan.DoesNotExist:
            return Response({"ok": False, "error": "chat_not_found"}, status=404)
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=400)
class ChatMessageView(APIView):
    """
    POST /api/chat/<id>/message/ - Send message to chat session
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, chat_id, *args, **kwargs):
        try:
            profile = request.user.profile
            message = request.data.get("message", "")
            
            if not message:
                return Response({"ok": False, "error": "message_required"}, status=400)
            
            from .models import EcoPlan
            chat = EcoPlan.objects.get(id=chat_id, profile=profile)
            
            # Get agent response
            profile_dict = {
                "name": profile.name,
                "email": profile.email,
                "location_name": profile.location_name,
                "age_group": profile.age_group,
                "gender": profile.gender,
                "lifestyle": profile.lifestyle,
                "lifestyle_summary": profile.lifestyle_summary
            }
            state = agent_app.invoke({"user_message": message, "profile": profile_dict})
            
            # Update chat with message and response
            messages = chat.context_snapshot.get("messages", [])
            messages.append({"role": "user", "content": message})
            messages.append({"role": "assistant", "content": state})
            
            # Update title with first message if it's "New Chat"
            title = chat.context_snapshot.get("title", "New Chat")
            if title == "New Chat" and len(messages) == 2:
                title = message[:50] + "..." if len(message) > 50 else message
            
            chat.context_snapshot = {
                "title": title,
                "messages": messages
            }
            chat.output = state
            chat.save()
            
            return Response({
                "ok": True,
                "response": state
            }, status=200)
        except EcoPlan.DoesNotExist:
            return Response({"ok": False, "error": "chat_not_found"}, status=404)
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=400)

class FollowActionPlanView(APIView):
    """
    POST /api/follow-plan/
    Body: { "chat_id": "uuid" }
    Returns: { "ok": true, "actions": [...] }
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        chat_id = request.data.get("chat_id")
        
        if not chat_id:
            return Response({"ok": False, "error": "chat_id_required"}, status=400)
        
        try:
            from .models import PlanAction
            profile = request.user.profile
            chat = EcoPlan.objects.get(id=chat_id, profile=profile)
            
            # Get the latest assistant message with actions
            messages = chat.context_snapshot.get("messages", [])
            latest_assistant_msg = None
            
            for msg in reversed(messages):
                if msg.get("role") == "assistant" and msg.get("content", {}).get("plan"):
                    latest_assistant_msg = msg
                    break
            
            if not latest_assistant_msg:
                return Response({"ok": False, "error": "no_actions_found"}, status=404)
            
            # Extract actions from the message
            plan_content = latest_assistant_msg["content"]["plan"]
            actions = plan_content.get("actions", [])
            
            # Add bonus action if exists
            if plan_content.get("bonus_action"):
                actions.append(plan_content["bonus_action"])
            
            # Add completed field to each action
            for action in actions:
                action["completed"] = False
            
            # Check if plan already followed
            try:
                existing_plan = PlanAction.objects.get(profile=profile, chat_id=chat_id)
                return Response({
                    "ok": False,
                    "error": "Plan already followed",
                    "message": "You have already followed this action plan"
                }, status=400)
            except PlanAction.DoesNotExist:
                # Create new PlanAction
                plan_action = PlanAction.objects.create(
                    profile=profile,
                    chat_id=chat_id,
                    actions=actions
                )
                
                return Response({
                    "ok": True,
                    "actions": actions,
                    "message": "Action plan followed successfully"
                }, status=200)
            
        except EcoPlan.DoesNotExist:
            return Response({"ok": False, "error": "chat_not_found"}, status=404)
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=500)

class ActionManagementView(APIView):
    """
    GET /api/actions/?chat_id=<id> - Get actions for a chat
    PUT /api/actions/ - Mark action as completed
    Body: { "chat_id": "uuid", "action_id": "string", "completed": true }
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        chat_id = request.query_params.get("chat_id")
        
        if not chat_id:
            return Response({"ok": False, "error": "chat_id_required"}, status=400)
        
        try:
            from .models import PlanAction
            profile = request.user.profile
            plan_action = PlanAction.objects.get(profile=profile, chat_id=chat_id)
            
            return Response({
                "ok": True,
                "actions": plan_action.actions
            }, status=200)
            
        except PlanAction.DoesNotExist:
            return Response({"ok": False, "error": "actions_not_found"}, status=404)
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=500)
    
    def put(self, request, *args, **kwargs):
        chat_id = request.data.get("chat_id")
        action_id = request.data.get("action_id")
        completed = request.data.get("completed", False)
        
        if not chat_id or not action_id:
            return Response({"ok": False, "error": "chat_id_and_action_id_required"}, status=400)
        
        try:
            from .models import PlanAction
            profile = request.user.profile
            plan_action = PlanAction.objects.get(profile=profile, chat_id=chat_id)
            
            # Update the specific action
            actions = plan_action.actions
            for action in actions:
                if action.get("id") == action_id:
                    action["completed"] = completed
                    break
            
            plan_action.actions = actions
            plan_action.save()
            
            return Response({
                "ok": True,
                "actions": actions
            }, status=200)
            
        except PlanAction.DoesNotExist:
            return Response({"ok": False, "error": "actions_not_found"}, status=404)
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=500)
class AllFollowedPlansView(APIView):
    """
    GET /api/all-followed-plans/ - Get all followed action plans for user
    Returns: { "ok": true, "plans": [...] }
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        try:
            from .models import PlanAction
            profile = request.user.profile
            
            # Get all followed plans for the user
            followed_plans = PlanAction.objects.filter(profile=profile).order_by('-created_at')
            
            plans_data = []
            for plan in followed_plans:
                # Get chat title from EcoPlan
                try:
                    chat = EcoPlan.objects.get(id=plan.chat_id, profile=profile)
                    chat_title = chat.context_snapshot.get("title", "Untitled Chat")
                except EcoPlan.DoesNotExist:
                    chat_title = "Untitled Chat"
                
                plans_data.append({
                    "chat_id": str(plan.chat_id),
                    "chat_title": chat_title,
                    "actions": plan.actions or [],
                    "created_at": plan.created_at,
                    "total_actions": len(plan.actions) if plan.actions else 0,
                    "completed_actions": len([a for a in (plan.actions or []) if a.get("completed", False)])
                })
            
            return Response({
                "ok": True,
                "plans": plans_data
            }, status=200)
            
        except Exception as e:
            return Response({"ok": False, "error": str(e)}, status=500)