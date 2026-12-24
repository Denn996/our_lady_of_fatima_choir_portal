from pathlib import Path
from rest_framework import serializers

from .models import (
    ChoirImage,
    Event,
    Leader,
    MusicNote,
    MusicRecording,
    MusicVideo,
    PracticeSchedule,
)


def _abs_url(context, file_field):
    if not file_field:
        return None
    request = context.get("request")
    if request:
        return request.build_absolute_uri(file_field.url)
    return file_field.url


def _file_size_bytes(file_field):
    try:
        return file_field.size if file_field else None
    except Exception:
        return None


def _file_ext(file_field):
    if not file_field:
        return ""
    return Path(file_field.name).suffix.lower().lstrip(".")


class LeaderSerializer(serializers.ModelSerializer):
    photo_url = serializers.SerializerMethodField()

    class Meta:
        model = Leader
        fields = [
            "id",
            "full_name",
            "title",
            "term",
            "voice_part",
            "photo",
            "photo_url",
            "bio",
            "phone_number",
            "email",
            "display_order",
            "is_current",
            "created_at",
            "updated_at",
        ]

    def get_photo_url(self, obj):
        return _abs_url(self.context, obj.photo)


class EventSerializer(serializers.ModelSerializer):
    poster_url = serializers.SerializerMethodField()
    category_display = serializers.CharField(
        source="get_category_display", read_only=True
    )
    created_by_name = serializers.SerializerMethodField()
    rsvp_count = serializers.SerializerMethodField()
    user_rsvped = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            "id",
            "title",
            "category",
            "category_display",
            "event_date",
            "start_time",
            "end_time",
            "venue",
            "description",
            "poster",
            "poster_url",
            "is_pinned",
            "is_published",
            "rsvp_count",
            "user_rsvped",
            "created_by_name",
            "created_at",
            "updated_at",
        ]

    def get_poster_url(self, obj):
        return _abs_url(self.context, obj.poster)

    def get_created_by_name(self, obj):
        return obj.created_by.full_name if obj.created_by else "Choir Admin"

    def get_rsvp_count(self, obj):
        if hasattr(obj, "rsvp_total"):
            return obj.rsvp_total
        return obj.rsvps.count()

    def get_user_rsvped(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        if hasattr(obj, "user_rsvp_ids"):
            return obj.id in obj.user_rsvp_ids
        rsvp_set = self.context.get("user_rsvp_ids")
        if rsvp_set is not None:
            return obj.id in rsvp_set
        return obj.rsvps.filter(user=request.user).exists()


class PracticeScheduleSerializer(serializers.ModelSerializer):
    day_display = serializers.CharField(
        source="get_day_of_week_display", read_only=True
    )
    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = PracticeSchedule
        fields = [
            "id",
            "day_of_week",
            "day_display",
            "day_order",
            "start_time",
            "end_time",
            "venue",
            "focus",
            "trainer_name",
            "notice",
            "is_active",
            "updated_by_name",
            "updated_at",
        ]

    def get_updated_by_name(self, obj):
        return obj.updated_by.full_name if obj.updated_by else "Choir Admin"


class MusicRecordingSerializer(serializers.ModelSerializer):
    audio_url = serializers.SerializerMethodField()
    cover_image_url = serializers.SerializerMethodField()
    file_size = serializers.SerializerMethodField()
    file_extension = serializers.SerializerMethodField()
    category_display = serializers.CharField(
        source="get_category_display", read_only=True
    )
    voice_focus_display = serializers.CharField(
        source="get_voice_focus_display", read_only=True
    )
    uploaded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = MusicRecording
        fields = [
            "id",
            "title",
            "composer",
            "category",
            "category_display",
            "voice_focus",
            "voice_focus_display",
            "audio_file",
            "audio_url",
            "cover_image",
            "cover_image_url",
            "duration",
            "lyrics_or_notes",
            "recorded_date",
            "is_featured",
            "download_count",
            "file_size",
            "file_extension",
            "uploaded_by_name",
            "created_at",
        ]
        read_only_fields = ["download_count"]

    def get_audio_url(self, obj):
        return _abs_url(self.context, obj.audio_file)

    def get_cover_image_url(self, obj):
        return _abs_url(self.context, obj.cover_image)

    def get_file_size(self, obj):
        return _file_size_bytes(obj.audio_file)

    def get_file_extension(self, obj):
        return _file_ext(obj.audio_file)

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.full_name if obj.uploaded_by else "Choir Admin"


class MusicVideoSerializer(serializers.ModelSerializer):
    video_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    file_size = serializers.SerializerMethodField()
    file_extension = serializers.SerializerMethodField()
    has_downloadable_file = serializers.SerializerMethodField()
    category_display = serializers.CharField(
        source="get_category_display", read_only=True
    )
    uploaded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = MusicVideo
        fields = [
            "id",
            "title",
            "category",
            "category_display",
            "description",
            "video_file",
            "video_url",
            "external_url",
            "thumbnail",
            "thumbnail_url",
            "shoot_date",
            "location",
            "is_featured",
            "download_count",
            "file_size",
            "file_extension",
            "has_downloadable_file",
            "uploaded_by_name",
            "created_at",
        ]
        read_only_fields = ["download_count"]

    def validate(self, attrs):
        video_file = attrs.get("video_file", getattr(self.instance, "video_file", None))
        external_url = attrs.get(
            "external_url", getattr(self.instance, "external_url", "")
        )
        if not video_file and not external_url:
            raise serializers.ValidationError(
                "Please upload a video file or provide an external video link."
            )
        return attrs

    def get_video_url(self, obj):
        return _abs_url(self.context, obj.video_file)

    def get_thumbnail_url(self, obj):
        return _abs_url(self.context, obj.thumbnail)

    def get_file_size(self, obj):
        return _file_size_bytes(obj.video_file)

    def get_file_extension(self, obj):
        return _file_ext(obj.video_file)

    def get_has_downloadable_file(self, obj):
        return bool(obj.video_file)

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.full_name if obj.uploaded_by else "Choir Admin"


class ChoirImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    file_size = serializers.SerializerMethodField()
    file_extension = serializers.SerializerMethodField()
    album_display = serializers.CharField(
        source="get_album_display", read_only=True
    )
    uploaded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ChoirImage
        fields = [
            "id",
            "title",
            "album",
            "album_display",
            "image",
            "image_url",
            "caption",
            "taken_date",
            "location",
            "download_count",
            "file_size",
            "file_extension",
            "uploaded_by_name",
            "created_at",
        ]
        read_only_fields = ["download_count"]

    def get_image_url(self, obj):
        return _abs_url(self.context, obj.image)

    def get_file_size(self, obj):
        return _file_size_bytes(obj.image)

    def get_file_extension(self, obj):
        return _file_ext(obj.image)

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.full_name if obj.uploaded_by else "Choir Admin"


class MusicNoteSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    file_size = serializers.SerializerMethodField()
    file_extension = serializers.SerializerMethodField()
    notation_type_display = serializers.CharField(
        source="get_notation_type_display", read_only=True
    )
    voice_part_display = serializers.CharField(
        source="get_voice_part_display", read_only=True
    )
    uploaded_by_name = serializers.SerializerMethodField()
    uploaded_by_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = MusicNote
        fields = [
            "id",
            "title",
            "composer",
            "notation_type",
            "notation_type_display",
            "voice_part",
            "voice_part_display",
            "liturgical_category",
            "key_signature",
            "tempo",
            "note_file",
            "file_url",
            "teaching_notes",
            "download_count",
            "file_size",
            "file_extension",
            "uploaded_by_id",
            "uploaded_by_name",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["download_count", "uploaded_by_id"]

    def get_file_url(self, obj):
        return _abs_url(self.context, obj.note_file)

    def get_file_size(self, obj):
        return _file_size_bytes(obj.note_file)

    def get_file_extension(self, obj):
        return _file_ext(obj.note_file)

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.full_name if obj.uploaded_by else "Choir Trainer"
