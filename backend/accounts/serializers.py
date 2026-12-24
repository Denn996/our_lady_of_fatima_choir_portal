from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User


class UserSerializer(serializers.ModelSerializer):
    avatar_url = serializers.SerializerMethodField()
    is_choir_admin = serializers.BooleanField(read_only=True)
    is_teacher = serializers.BooleanField(read_only=True)
    voice_part_display = serializers.CharField(
        source="get_voice_part_display", read_only=True
    )
    role_display = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "role",
            "role_display",
            "voice_part",
            "voice_part_display",
            "registration_number",
            "phone_number",
            "year_of_study",
            "faculty_or_course",
            "avatar",
            "avatar_url",
            "is_approved",
            "is_active",
            "is_active_member",
            "is_choir_admin",
            "is_teacher",
            "joined_date",
            "bio",
            "date_joined",
        ]
        read_only_fields = [
            "id",
            "role",
            "is_approved",
            "is_active",
            "joined_date",
            "date_joined",
        ]

    def get_avatar_url(self, obj):
        if not obj.avatar:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(obj.avatar.url)
        return obj.avatar.url


class PublicMemberSerializer(serializers.ModelSerializer):
    """Non-sensitive choir register serializer visible to approved members."""

    avatar_url = serializers.SerializerMethodField()
    voice_part_display = serializers.CharField(
        source="get_voice_part_display", read_only=True
    )
    role_display = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "full_name",
            "role",
            "role_display",
            "voice_part",
            "voice_part_display",
            "year_of_study",
            "faculty_or_course",
            "avatar_url",
            "joined_date",
            "is_active_member",
            "bio",
        ]

    def get_avatar_url(self, obj):
        if not obj.avatar:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(obj.avatar.url)
        return obj.avatar.url


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "full_name",
            "password",
            "password_confirm",
            "voice_part",
            "registration_number",
            "phone_number",
            "year_of_study",
            "faculty_or_course",
        ]

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def validate_username(self, value):
        username = value.strip()
        if User.objects.filter(username__iexact=username).exists():
            raise serializers.ValidationError("This username is already taken.")
        return username

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError(
                {"password_confirm": "Passwords do not match."}
            )
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")
        validated_data["email"] = validated_data["email"].lower()
        # Self-registered members await admin approval
        user = User(**validated_data, role=User.Role.MEMBER, is_approved=False)
        user.set_password(password)
        user.save()
        return user


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(help_text="Email or username")
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        identifier = attrs.get("identifier", "").strip()
        password = attrs.get("password", "")

        user = None
        if "@" in identifier:
            candidate = User.objects.filter(email__iexact=identifier).first()
            if candidate:
                user = authenticate(username=candidate.username, password=password)
        else:
            candidate = User.objects.filter(username__iexact=identifier).first()
            if candidate:
                user = authenticate(username=candidate.username, password=password)

        if not user:
            raise serializers.ValidationError(
                "Invalid email/username or password."
            )
        if not user.is_active:
            raise serializers.ValidationError(
                "This account has been deactivated. Please contact the choir admin."
            )
        if not (user.is_approved or user.is_choir_admin):
            raise serializers.ValidationError(
                "Your registration is awaiting choir admin approval. Please check back once approved."
            )

        refresh = RefreshToken.for_user(user)
        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": user,
        }


class AdminMemberCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8, required=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "password",
            "role",
            "voice_part",
            "registration_number",
            "phone_number",
            "year_of_study",
            "faculty_or_course",
            "is_approved",
            "is_active_member",
            "bio",
        ]

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def create(self, validated_data):
        password = validated_data.pop("password")
        validated_data.setdefault("is_approved", True)
        user = User(**validated_data)
        if user.role == User.Role.ADMIN:
            user.is_staff = True
        user.set_password(password)
        user.save()
        return user


class AdminMemberUpdateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, min_length=8, required=False, allow_blank=True
    )

    class Meta:
        model = User
        fields = [
            "full_name",
            "email",
            "role",
            "voice_part",
            "registration_number",
            "phone_number",
            "year_of_study",
            "faculty_or_course",
            "is_approved",
            "is_active",
            "is_active_member",
            "bio",
            "password",
        ]

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        if instance.role == User.Role.ADMIN:
            instance.is_staff = True
        instance.save()
        return instance
