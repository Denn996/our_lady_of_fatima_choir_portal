from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = (
        "username",
        "full_name",
        "email",
        "voice_part",
        "role",
        "is_approved",
        "is_active_member",
        "joined_date",
    )
    list_filter = ("role", "voice_part", "is_approved", "is_active_member", "is_staff")
    search_fields = ("username", "full_name", "email", "registration_number")
    ordering = ("full_name",)
    actions = ["approve_selected_members"]

    fieldsets = BaseUserAdmin.fieldsets + (
        (
            "Choir Profile",
            {
                "fields": (
                    "full_name",
                    "role",
                    "voice_part",
                    "registration_number",
                    "phone_number",
                    "year_of_study",
                    "faculty_or_course",
                    "avatar",
                    "bio",
                    "is_approved",
                    "is_active_member",
                )
            },
        ),
    )

    @admin.action(description="Approve selected choir members")
    def approve_selected_members(self, request, queryset):
        queryset.update(is_approved=True, is_active=True)
