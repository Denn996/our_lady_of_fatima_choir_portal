from pathlib import Path
from django.conf import settings
from django.core.exceptions import ValidationError

ALLOWED_AUDIO_EXTS = {".mp3", ".wav", ".m4a", ".ogg", ".aac", ".flac"}
ALLOWED_VIDEO_EXTS = {".mp4", ".webm", ".mov", ".mkv", ".m4v"}
ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_NOTE_EXTS = {".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".mid", ".midi", ".xml", ".musicxml", ".txt"}


def _validate_file(file_obj, allowed_exts, max_mb, label):
    if not file_obj:
        return
    ext = Path(file_obj.name).suffix.lower()
    if ext not in allowed_exts:
        allowed_str = ", ".join(sorted(allowed_exts))
        raise ValidationError(
            f"Unsupported {label} format '{ext}'. Allowed formats: {allowed_str}"
        )
    max_bytes = max_mb * 1024 * 1024
    if file_obj.size > max_bytes:
        raise ValidationError(
            f"{label.capitalize()} file exceeds maximum allowed size of {max_mb} MB."
        )


def validate_audio_file(file_obj):
    _validate_file(
        file_obj, ALLOWED_AUDIO_EXTS, settings.MAX_AUDIO_SIZE_MB, "audio"
    )


def validate_video_file(file_obj):
    _validate_file(
        file_obj, ALLOWED_VIDEO_EXTS, settings.MAX_VIDEO_SIZE_MB, "video"
    )


def validate_image_file(file_obj):
    _validate_file(
        file_obj, ALLOWED_IMAGE_EXTS, settings.MAX_IMAGE_SIZE_MB, "image"
    )


def validate_note_file(file_obj):
    _validate_file(
        file_obj, ALLOWED_NOTE_EXTS, settings.MAX_NOTE_SIZE_MB, "music note"
    )
