import csv
from django.db.models import Q
from django.http import HttpResponse
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .permissions import IsApprovedMember, IsChoirAdmin
from .serializers import (
    AdminMemberCreateSerializer,
    AdminMemberUpdateSerializer,
    LoginSerializer,
    PublicMemberSerializer,
    RegisterSerializer,
    UserSerializer,
)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                "message": (
                    "Registration submitted! Once the choir admin approves your "
                    "account, you will be able to log in and download music notes, "
                    "recordings, photos, and videos."
                ),
                "user": UserSerializer(user, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        return Response(
            {
                "access": serializer.validated_data["access"],
                "refresh": serializer.validated_data["refresh"],
                "user": UserSerializer(user, context={"request": request}).data,
            }
        )


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({"message": "Logged out successfully."})


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        return Response(
            UserSerializer(request.user, context={"request": request}).data
        )

    def patch(self, request):
        serializer = UserSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ChoirMemberRegisterViewSet(viewsets.ModelViewSet):
    """
    Members register:
    - Approved members can view active choir members (non-sensitive fields).
    - Choir admins can view full member records, approve/reject, create, update, delete, export CSV.
    """

    queryset = User.objects.all().order_by("full_name", "username")
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [IsApprovedMember()]
        return [IsChoirAdmin()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not (user.is_authenticated and user.is_choir_admin):
            qs = qs.filter(is_approved=True, is_active=True, is_active_member=True)

        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(full_name__icontains=search)
                | Q(username__icontains=search)
                | Q(email__icontains=search)
                | Q(registration_number__icontains=search)
                | Q(faculty_or_course__icontains=search)
            )

        voice_part = self.request.query_params.get("voice_part", "").strip()
        if voice_part:
            qs = qs.filter(voice_part=voice_part)

        role = self.request.query_params.get("role", "").strip()
        if role:
            qs = qs.filter(role=role)

        approved = self.request.query_params.get("is_approved", "").strip().lower()
        if approved in ("true", "1") and user.is_choir_admin:
            qs = qs.filter(is_approved=True)
        elif approved in ("false", "0") and user.is_choir_admin:
            qs = qs.filter(is_approved=False)

        return qs

    def get_serializer_class(self):
        if self.action == "create":
            return AdminMemberCreateSerializer
        if self.action in ("update", "partial_update"):
            return AdminMemberUpdateSerializer
        if self.request.user.is_authenticated and self.request.user.is_choir_admin:
            return UserSerializer
        return PublicMemberSerializer

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        member = self.get_object()
        member.is_approved = True
        member.is_active = True
        member.save(update_fields=["is_approved", "is_active"])
        return Response(
            {
                "message": f"{member.full_name} has been approved.",
                "member": UserSerializer(member, context={"request": request}).data,
            }
        )

    @action(detail=True, methods=["post"])
    def suspend(self, request, pk=None):
        member = self.get_object()
        if member == request.user:
            return Response(
                {"detail": "You cannot suspend your own admin account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        member.is_approved = False
        member.save(update_fields=["is_approved"])
        return Response(
            {
                "message": f"{member.full_name}'s portal access has been revoked.",
                "member": UserSerializer(member, context={"request": request}).data,
            }
        )

    @action(detail=False, methods=["get"])
    def export_csv(self, request):
        members = self.get_queryset()
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = (
            'attachment; filename="fatima_choir_members_register.csv"'
        )
        writer = csv.writer(response)
        writer.writerow(
            [
                "Full Name",
                "Username",
                "Email",
                "Registration Number",
                "Voice Part",
                "Role",
                "Phone Number",
                "Year of Study",
                "Faculty / Course",
                "Approved",
                "Active Member",
                "Joined Date",
            ]
        )
        for m in members:
            writer.writerow(
                [
                    m.full_name,
                    m.username,
                    m.email,
                    m.registration_number,
                    m.get_voice_part_display(),
                    m.get_role_display(),
                    m.phone_number,
                    m.year_of_study,
                    m.faculty_or_course,
                    "Yes" if m.is_approved else "No",
                    "Yes" if m.is_active_member else "No",
                    m.joined_date.isoformat(),
                ]
            )
        return response
