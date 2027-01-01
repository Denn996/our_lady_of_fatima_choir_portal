from pathlib import Path
from django.db.models import Count, F, Q, Sum
from django.http import FileResponse, Http404, HttpResponse
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import (
    IsApprovedMember,
    IsChoirAdminOrReadOnly,
    IsTeacherOrAdminOrReadOnly,
)

from .models import (
    ChoirImage,
    Event,
    EventRSVP,
    Leader,
    MusicNote,
    MusicRecording,
    MusicVideo,
    PracticeSchedule,
    SavedItem,
)
from .serializers import (
    ChoirImageSerializer,
    EventSerializer,
    LeaderSerializer,
    MusicNoteSerializer,
    MusicRecordingSerializer,
    MusicVideoSerializer,
    PracticeScheduleSerializer,
)


def _serve_download(instance, file_field, download_title):
    if not file_field:
        raise Http404("No downloadable file is attached to this item.")
    try:
        file_handle = file_field.open("rb")
    except FileNotFoundError:
        raise Http404("The requested file was not found on storage.")

    ext = Path(file_field.name).suffix.lower()
    safe_name = f"{slugify(download_title) or 'choir-file'}{ext}"

    type(instance).objects.filter(pk=instance.pk).update(
        download_count=F("download_count") + 1
    )

    response = FileResponse(file_handle, as_attachment=True, filename=safe_name)
    response["Access-Control-Expose-Headers"] = "Content-Disposition"
    return response


class LeaderViewSet(viewsets.ModelViewSet):
    queryset = Leader.objects.all()
    serializer_class = LeaderSerializer
    permission_classes = [IsChoirAdminOrReadOnly]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        qs = super().get_queryset()
        current_only = self.request.query_params.get("current", "").lower()
        if current_only in ("true", "1"):
            qs = qs.filter(is_current=True)
        term = self.request.query_params.get("term", "").strip()
        if term:
            qs = qs.filter(term__icontains=term)
        return qs


class EventViewSet(viewsets.ModelViewSet):
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = [IsChoirAdminOrReadOnly]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def get_queryset(self):
        qs = super().get_queryset().annotate(rsvp_total=Count("rsvps"))
        user = self.request.user
        if not (user.is_authenticated and user.is_choir_admin):
            qs = qs.filter(is_published=True)

        upcoming = self.request.query_params.get("upcoming", "").lower()
        if upcoming in ("true", "1"):
            qs = qs.filter(event_date__gte=timezone.localdate())

        category = self.request.query_params.get("category", "").strip()
        if category:
            qs = qs.filter(category=category)

        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(venue__icontains=search)
                | Q(description__icontains=search)
            )
        return qs

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        user = self.request.user
        if user and user.is_authenticated:
            ctx["user_rsvp_ids"] = set(
                EventRSVP.objects.filter(user=user).values_list("event_id", flat=True)
            )
        return ctx

    @action(detail=True, methods=["post"], permission_classes=[IsApprovedMember])
    def rsvp(self, request, pk=None):
        event = self.get_object()
        existing = EventRSVP.objects.filter(event=event, user=request.user).first()
        if existing:
            existing.delete()
            attending = False
        else:
            EventRSVP.objects.create(event=event, user=request.user)
            attending = True
        return Response(
            {
                "event_id": event.id,
                "user_rsvped": attending,
                "rsvp_count": event.rsvps.count(),
                "message": (
                    "You are marked as attending this event."
                    if attending
                    else "Your RSVP has been removed."
                ),
            }
        )

    @action(detail=True, methods=["get"], permission_classes=[permissions.AllowAny])
    def ics(self, request, pk=None):
        event = self.get_object()
        date_str = event.event_date.strftime("%Y%m%d")
        if event.start_time:
            dt_start = f"DTSTART:{date_str}T{event.start_time.strftime('%H%M%S')}"
        else:
            dt_start = f"DTSTART;VALUE=DATE:{date_str}"
        if event.end_time:
            dt_end = f"DTEND:{date_str}T{event.end_time.strftime('%H%M%S')}"
        elif event.start_time:
            end_hr = (event.start_time.hour + 2) % 24
            dt_end = f"DTEND:{date_str}T{end_hr:02d}{event.start_time.strftime('%M%S')}"
        else:
            dt_end = f"DTEND;VALUE=DATE:{date_str}"

        clean_desc = (event.description or "").replace("\n", "\\n")
        ics_body = "\r\n".join(
            [
                "BEGIN:VCALENDAR",
                "VERSION:2.0",
                "PRODID:-//St. Augustine Chaplaincy Catholic Church Choir//Portal//EN",
                "BEGIN:VEVENT",
                f"UID:event-{event.id}@fatimachoir.ttu.ac.ke",
                dt_start,
                dt_end,
                f"SUMMARY:{event.title}",
                f"LOCATION:{event.venue}",
                f"DESCRIPTION:{clean_desc}",
                "END:VEVENT",
                "END:VCALENDAR",
                "",
            ]
        )
        filename = f"{slugify(event.title) or 'choir-event'}.ics"
        response = HttpResponse(ics_body, content_type="text/calendar; charset=utf-8")
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response


class PracticeScheduleViewSet(viewsets.ModelViewSet):
    queryset = PracticeSchedule.objects.all()
    serializer_class = PracticeScheduleSerializer
    permission_classes = [IsChoirAdminOrReadOnly]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not (user.is_authenticated and user.is_choir_admin):
            qs = qs.filter(is_active=True)
        return qs

    def perform_create(self, serializer):
        serializer.save(updated_by=self.request.user)

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user)


class MusicRecordingViewSet(viewsets.ModelViewSet):
    queryset = MusicRecording.objects.select_related("uploaded_by").all()
    serializer_class = MusicRecordingSerializer
    permission_classes = [IsChoirAdminOrReadOnly]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get("category", "").strip()
        if category:
            qs = qs.filter(category=category)
        voice_focus = self.request.query_params.get("voice_focus", "").strip()
        if voice_focus:
            qs = qs.filter(voice_focus=voice_focus)
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(composer__icontains=search)
                | Q(lyrics_or_notes__icontains=search)
            )
        featured = self.request.query_params.get("featured", "").lower()
        if featured in ("true", "1"):
            qs = qs.filter(is_featured=True)
        return qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)

    @action(
        detail=True,
        methods=["get"],
        permission_classes=[IsApprovedMember],
    )
    def download(self, request, pk=None):
        recording = self.get_object()
        return _serve_download(recording, recording.audio_file, recording.title)


class MusicVideoViewSet(viewsets.ModelViewSet):
    queryset = MusicVideo.objects.select_related("uploaded_by").all()
    serializer_class = MusicVideoSerializer
    permission_classes = [IsChoirAdminOrReadOnly]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get("category", "").strip()
        if category:
            qs = qs.filter(category=category)
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(location__icontains=search)
            )
        featured = self.request.query_params.get("featured", "").lower()
        if featured in ("true", "1"):
            qs = qs.filter(is_featured=True)
        return qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)

    @action(
        detail=True,
        methods=["get"],
        permission_classes=[IsApprovedMember],
    )
    def download(self, request, pk=None):
        video = self.get_object()
        if not video.video_file:
            return Response(
                {
                    "detail": (
                        "This video is hosted externally and does not have a "
                        "direct file upload attached."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )
        return _serve_download(video, video.video_file, video.title)


class ChoirImageViewSet(viewsets.ModelViewSet):
    queryset = ChoirImage.objects.select_related("uploaded_by").all()
    serializer_class = ChoirImageSerializer
    permission_classes = [IsChoirAdminOrReadOnly]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = super().get_queryset()
        album = self.request.query_params.get("album", "").strip()
        if album:
            qs = qs.filter(album=album)
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(caption__icontains=search)
                | Q(location__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)

    @action(
        detail=True,
        methods=["get"],
        permission_classes=[IsApprovedMember],
    )
    def download(self, request, pk=None):
        img = self.get_object()
        return _serve_download(img, img.image, img.title)


class MusicNoteViewSet(viewsets.ModelViewSet):
    queryset = MusicNote.objects.select_related("uploaded_by").all()
    serializer_class = MusicNoteSerializer
    permission_classes = [IsTeacherOrAdminOrReadOnly]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = super().get_queryset()
        notation_type = self.request.query_params.get("notation_type", "").strip()
        if notation_type:
            qs = qs.filter(notation_type=notation_type)
        voice_part = self.request.query_params.get("voice_part", "").strip()
        if voice_part:
            qs = qs.filter(voice_part=voice_part)
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(composer__icontains=search)
                | Q(liturgical_category__icontains=search)
                | Q(teaching_notes__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)

    @action(
        detail=True,
        methods=["get"],
        permission_classes=[IsApprovedMember],
    )
    def download(self, request, pk=None):
        note = self.get_object()
        return _serve_download(note, note.note_file, note.title)


class PortalStatsView(APIView):
    """Public summary counts plus extra admin analytics when authenticated as admin."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        today = timezone.localdate()
        rec_downloads = (
            MusicRecording.objects.aggregate(total=Sum("download_count"))["total"] or 0
        )
        vid_downloads = (
            MusicVideo.objects.aggregate(total=Sum("download_count"))["total"] or 0
        )
        img_downloads = (
            ChoirImage.objects.aggregate(total=Sum("download_count"))["total"] or 0
        )
        note_downloads = (
            MusicNote.objects.aggregate(total=Sum("download_count"))["total"] or 0
        )

        data = {
            "members_count": User.objects.filter(
                is_approved=True, is_active=True, is_active_member=True
            ).count(),
            "leaders_count": Leader.objects.filter(is_current=True).count(),
            "recordings_count": MusicRecording.objects.count(),
            "videos_count": MusicVideo.objects.count(),
            "images_count": ChoirImage.objects.count(),
            "videos_and_photos_count": (
                MusicVideo.objects.count() + ChoirImage.objects.count()
            ),
            "music_notes_count": MusicNote.objects.count(),
            "upcoming_events_count": Event.objects.filter(
                is_published=True, event_date__gte=today
            ).count(),
            "practice_slots_count": PracticeSchedule.objects.filter(
                is_active=True
            ).count(),
        }

        if request.user.is_authenticated and request.user.is_choir_admin:
            voice_counts = {}
            for key, label in User.VoicePart.choices:
                voice_counts[key] = {
                    "label": label,
                    "count": User.objects.filter(
                        is_approved=True, is_active=True, voice_part=key
                    ).count(),
                }
            data.update(
                {
                    "pending_approvals_count": User.objects.filter(
                        is_approved=False, is_active=True
                    ).count(),
                    "teachers_count": User.objects.filter(
                        role=User.Role.TEACHER, is_approved=True
                    ).count(),
                    "total_downloads": (
                        rec_downloads + vid_downloads + img_downloads + note_downloads
                    ),
                    "downloads_breakdown": {
                        "recordings": rec_downloads,
                        "videos": vid_downloads,
                        "images": img_downloads,
                        "music_notes": note_downloads,
                    },
                    "voice_part_breakdown": voice_counts,
                    "total_rsvps": EventRSVP.objects.filter(
                        event__event_date__gte=today
                    ).count(),
                }
            )

        return Response(data)


class BookmarksView(APIView):
    permission_classes = [IsApprovedMember]

    def get(self, request):
        saved = list(SavedItem.objects.filter(user=request.user))
        grouped = {"recording": [], "video": [], "note": [], "image": []}
        for s in saved:
            grouped.setdefault(s.item_type, []).append(s.object_id)

        recs = MusicRecording.objects.filter(id__in=grouped["recording"])
        vids = MusicVideo.objects.filter(id__in=grouped["video"])
        notes = MusicNote.objects.filter(id__in=grouped["note"])
        imgs = ChoirImage.objects.filter(id__in=grouped["image"])

        ctx = {"request": request}
        return Response(
            {
                "ids": grouped,
                "recordings": MusicRecordingSerializer(recs, many=True, context=ctx).data,
                "videos": MusicVideoSerializer(vids, many=True, context=ctx).data,
                "music_notes": MusicNoteSerializer(notes, many=True, context=ctx).data,
                "images": ChoirImageSerializer(imgs, many=True, context=ctx).data,
            }
        )


class BookmarkToggleView(APIView):
    permission_classes = [IsApprovedMember]

    def post(self, request):
        item_type = str(request.data.get("item_type", "")).strip()
        object_id = request.data.get("object_id")
        valid_types = {c[0] for c in SavedItem.ItemType.choices}
        if item_type not in valid_types or not str(object_id).isdigit():
            return Response(
                {"detail": "Invalid item_type or object_id."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        object_id = int(object_id)
        existing = SavedItem.objects.filter(
            user=request.user, item_type=item_type, object_id=object_id
        ).first()
        if existing:
            existing.delete()
            return Response({"saved": False, "item_type": item_type, "object_id": object_id})
        SavedItem.objects.create(
            user=request.user, item_type=item_type, object_id=object_id
        )
        return Response({"saved": True, "item_type": item_type, "object_id": object_id})


class GlobalSearchView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = request.query_params.get("q", "").strip()
        if len(q) < 2:
            return Response(
                {"recordings": [], "videos": [], "music_notes": [], "events": [], "leaders": []}
            )

        ctx = {"request": request}
        recordings = MusicRecording.objects.filter(
            Q(title__icontains=q) | Q(composer__icontains=q)
        )[:5]
        videos = MusicVideo.objects.filter(
            Q(title__icontains=q) | Q(description__icontains=q) | Q(location__icontains=q)
        )[:5]
        notes = MusicNote.objects.filter(
            Q(title__icontains=q)
            | Q(composer__icontains=q)
            | Q(liturgical_category__icontains=q)
        )[:5]
        events = Event.objects.filter(is_published=True).filter(
            Q(title__icontains=q) | Q(venue__icontains=q) | Q(description__icontains=q)
        )[:5]
        leaders = Leader.objects.filter(
            Q(full_name__icontains=q) | Q(title__icontains=q) | Q(voice_part__icontains=q)
        )[:5]

        return Response(
            {
                "recordings": MusicRecordingSerializer(recordings, many=True, context=ctx).data,
                "videos": MusicVideoSerializer(videos, many=True, context=ctx).data,
                "music_notes": MusicNoteSerializer(notes, many=True, context=ctx).data,
                "events": EventSerializer(events, many=True, context=ctx).data,
                "leaders": LeaderSerializer(leaders, many=True, context=ctx).data,
            }
        )
