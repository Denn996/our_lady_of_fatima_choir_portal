from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "admin", "Admin"
        TEACHER = "teacher", "Teacher / Trainer"
        MEMBER = "member", "Member"

    class VoicePart(models.TextChoices):
        SOPRANO = "soprano", "Soprano"
        ALTO = "alto", "Alto"
        TENOR = "tenor", "Tenor"
        BASS = "bass", "Bass"
        INSTRUMENTALIST = "instrumentalist", "Instrumentalist"
        DIRECTOR = "director", "Director / Non-Singing"

    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.MEMBER)
    voice_part = models.CharField(
        max_length=20, choices=VoicePart.choices, default=VoicePart.SOPRANO
    )
    registration_number = models.CharField(
        max_length=50,
        blank=True,
        help_text="Taita Taveta University student registration number",
    )
    phone_number = models.CharField(max_length=30, blank=True)
    year_of_study = models.CharField(max_length=30, blank=True)
    faculty_or_course = models.CharField(max_length=120, blank=True)
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)
    is_approved = models.BooleanField(default=False)
    is_active_member = models.BooleanField(default=True)
    joined_date = models.DateField(auto_now_add=True)
    bio = models.TextField(blank=True)

    REQUIRED_FIELDS = ["email", "full_name"]

    class Meta:
        ordering = ["full_name", "username"]

    def __str__(self):
        return f"{self.full_name or self.username} ({self.get_voice_part_display()})"

    @property
    def is_choir_admin(self):
        return self.is_superuser or self.is_staff or self.role == self.Role.ADMIN

    @property
    def is_teacher(self):
        return self.is_choir_admin or self.role == self.Role.TEACHER

    @property
    def can_access_member_portal(self):
        return self.is_active and (self.is_approved or self.is_choir_admin)
