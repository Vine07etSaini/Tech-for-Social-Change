from django.db import models
from django.contrib.auth.models import User
import uuid

class UserProfile(models.Model):
    id = models.UUIDField(default=uuid.uuid4, unique=True)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True , primary_key=True)
    location_name = models.CharField(max_length=200)
    age_group = models.CharField(max_length=50)
    gender = models.CharField(max_length=50 , null=True, blank=True)
    lifestyle = models.CharField(max_length=200 , null=True, blank=True)
    lifestyle_summary = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.name}'s Profile"
    
class EcoPlan(models.Model):
    STATUS_CHOICES = [
        ('generated', 'Generated'),
        ('verified', 'Verified'),
        ('error', 'Error'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, unique=True)
    profile = models.ForeignKey(UserProfile, on_delete=models.CASCADE, null=True, blank=True)
    context_snapshot = models.JSONField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"EcoPlan {self.id}"

class PlanAction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, unique=True)
    profile = models.ForeignKey(UserProfile, on_delete=models.CASCADE)
    chat_id = models.UUIDField(null=True, blank=True)
    actions = models.JSONField(null=True , blank= True)  # Store actions with completed field
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['profile', 'chat_id']
    
    def __str__(self):
        return f"Actions for {self.profile.name}"
    
class DataSource(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, unique=True)
    name = models.CharField(max_length=100)
    url = models.URLField()
    description = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name
