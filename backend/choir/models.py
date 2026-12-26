from django.conf import settings
from django.db import models

from .validators import (
    validate_audio_file,
    validate_image_file,
    validate_note_file,
    validate_video_file,
)


class StoredMedia(models.Model):
    name = models.CharField(max_length=500, primary_key=True)
    content = models.BinaryField()
    content_type = models.CharField(max_length=100, blank=True)
    size = models.PositiveBigIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)


class Leader(models.Model):
    full_name = models.CharField(max_length=150)
    title = models.CharField(
        max_length=120,
        help_text="e.g., Chairperson, Choir Master, Secretary, Soprano Section Leader",
    )
    term = models.CharField(
        max_length=40, default="2026/2027", help_text="Serving academic year / term"
    )
    voice_part = models.CharField(max_length=40, blank=True)
    photo = models.ImageField(
        upload_to="leaders/",
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    bio = models.TextField(blank=True)
    phone_number = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_current = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "full_name"]

    def __str__(self):
        return f"{self.full_name} — {self.title} ({self.term})"


class Event(models.Model):
    class Category(models.TextChoices):
        MASS = "mass", "Mass Animation"
        CONCERT = "concert", "Choir Concert"
        REHEARSAL = "rehearsal", "Special Rehearsal"
        RETREAT = "retreat", "Retreat / Outing"
        MEETING = "meeting", "Choir Meeting"
        FESTIVAL = "festival", "Music Festival"
        OUTREACH = "outreach", "Community Outreach"
        OTHER = "other", "Other Update"

    title = models.CharField(max_length=200)
    category = models.CharField(
        max_length=30, choices=Category.choices, default=Category.MASS
    )
    event_date = models.DateField()
    start_time = models.TimeField(blank=True, null=True)
    end_time = models.TimeField(blank=True, null=True)
    venue = models.CharField(max_length=200)
    description = models.TextField()
    poster = models.ImageField(
        upload_to="events/",
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    is_pinned = models.BooleanField(default=False)
    is_published = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_events",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_pinned", "event_date", "start_time"]

    def __str__(self):
        return f"{self.title} ({self.event_date})"


class PracticeSchedule(models.Model):
    class DayOfWeek(models.TextChoices):
        MONDAY = "monday", "Monday"
        TUESDAY = "tuesday", "Tuesday"
        WEDNESDAY = "wednesday", "Wednesday"
        THURSDAY = "thursday", "Thursday"
        FRIDAY = "friday", "Friday"
        SATURDAY = "saturday", "Saturday"
        SUNDAY = "sunday", "Sunday"

    day_of_week = models.CharField(max_length=15, choices=DayOfWeek.choices)
    day_order = models.PositiveSmallIntegerField(default=0, editable=False)
    start_time = models.TimeField()
    end_time = models.TimeField()
    venue = models.CharField(max_length=200)
    focus = models.CharField(
        max_length=200,
        help_text="e.g., Full Choir (SATB), Voice Sectional Training, Sunday Mass Prep",
    )
    trainer_name = models.CharField(max_length=120, blank=True)
    notice = models.TextField(
        blank=True,
        help_text="Optional temporary update or announcement for this practice slot",
    )
    is_active = models.BooleanField(default=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_schedules",
    )
    updated_at = models.DateTimeField(auto_now=True)

    DAY_INDEX = {
        "monday": 1,
        "tuesday": 2,
        "wednesday": 3,
        "thursday": 4,
        "friday": 5,
        "saturday": 6,
        "sunday": 7,
    }

    class Meta:
        ordering = ["day_order", "start_time"]

    def save(self, *args, **kwargs):
        self.day_order = self.DAY_INDEX.get(self.day_of_week, 9)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.get_day_of_week_display()} {self.start_time}-{self.end_time} ({self.focus})"


class MusicRecording(models.Model):
    class Category(models.TextChoices):
        ENTRANCE = "entrance", "Entrance"
        KYRIE_GLORIA = "mass_parts", "Mass Parts (Kyrie/Gloria/Sanctus)"
        OFFERTORY = "offertory", "Offertory"
        COMMUNION = "communion", "Communion"
        THANKSGIVING = "thanksgiving", "Thanksgiving"
        MARIAN = "marian", "Marian Hymn"
        RECESSIONAL = "recessional", "Recessional"
        CONCERT = "concert", "Concert / Special"
        REHEARSAL = "rehearsal", "Rehearsal Audio"

    class VoiceFocus(models.TextChoices):
        ALL = "all", "Full Choir (SATB)"
        SOPRANO = "soprano", "Soprano"
        ALTO = "alto", "Alto"
        TENOR = "tenor", "Tenor"
        BASS = "bass", "Bass"
        INSTRUMENTAL = "instrumental", "Instrumental"

    title = models.CharField(max_length=200)
    composer = models.CharField(max_length=150, blank=True)
    category = models.CharField(
        max_length=30, choices=Category.choices, default=Category.OFFERTORY
    )
    voice_focus = models.CharField(
        max_length=20, choices=VoiceFocus.choices, default=VoiceFocus.ALL
    )
    audio_file = models.FileField(
        upload_to="recordings/", validators=[validate_audio_file]
    )
    cover_image = models.ImageField(
        upload_to="recordings/covers/",
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    duration = models.CharField(max_length=20, blank=True, help_text="e.g., 04:12")
    lyrics_or_notes = models.TextField(blank=True)
    recorded_date = models.DateField(blank=True, null=True)
    is_featured = models.BooleanField(default=False)
    download_count = models.PositiveIntegerField(default=0)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="uploaded_recordings",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_featured", "-created_at"]

    def __str__(self):
        return self.title


class MusicVideo(models.Model):
    class Category(models.TextChoices):
        MUSIC_VIDEO = "music_video", "Official Music Video"
        LIVE_MASS = "live_mass", "Live Mass Performance"
        CONCERT = "concert", "Concert / Festival"
        REHEARSAL = "rehearsal", "Rehearsal Highlight"
        SHORT = "short", "Short Clip / Promo"

    title = models.CharField(max_length=200)
    category = models.CharField(
        max_length=30, choices=Category.choices, default=Category.MUSIC_VIDEO
    )
    description = models.TextField(blank=True)
    video_file = models.FileField(
        upload_to="videos/",
        blank=True,
        null=True,
        validators=[validate_video_file],
    )
    external_url = models.URLField(
        blank=True,
        help_text="Optional YouTube or Vimeo link for large HD videos",
    )
    thumbnail = models.ImageField(
        upload_to="videos/thumbnails/",
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    shoot_date = models.DateField(blank=True, null=True)
    location = models.CharField(max_length=200, blank=True)
    is_featured = models.BooleanField(default=False)
    download_count = models.PositiveIntegerField(default=0)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="uploaded_videos",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_featured", "-created_at"]

    def __str__(self):
        return self.title


class ChoirImage(models.Model):
    class Album(models.TextChoices):
        MASS = "mass", "Mass & Liturgy"
        REHEARSAL = "rehearsal", "Rehearsals"
        CONCERT = "concert", "Concerts & Shoots"
        RETREAT = "retreat", "Retreats & Outings"
        LEADERSHIP = "leadership", "Choir Leadership"
        PORTRAIT = "portrait", "Group Portraits"

    title = models.CharField(max_length=200)
    album = models.CharField(
        max_length=30, choices=Album.choices, default=Album.MASS
    )
    image = models.ImageField(
        upload_to="gallery/", validators=[validate_image_file]
    )
    caption = models.TextField(blank=True)
    taken_date = models.DateField(blank=True, null=True)
    location = models.CharField(max_length=200, blank=True)
    download_count = models.PositiveIntegerField(default=0)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="uploaded_images",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-taken_date", "-created_at"]

    def __str__(self):
        return self.title


class MusicNote(models.Model):
    class NotationType(models.TextChoices):
        STAFF = "staff", "Staff Notation"
        SOLFA = "solfa", "Tonic Sol-fa"
        CHORDS = "chords", "Lyrics & Chords"
        TRAINING = "training", "Training / Theory Guide"

    class VoicePart(models.TextChoices):
        FULL = "full", "Full Score (SATB)"
        SOPRANO = "soprano", "Soprano"
        ALTO = "alto", "Alto"
        TENOR = "tenor", "Tenor"
        BASS = "bass", "Bass"
        INSTRUMENTAL = "instrumental", "Instrumental / Keyboard"

    title = models.CharField(max_length=200)
    composer = models.CharField(max_length=150, blank=True)
    notation_type = models.CharField(
        max_length=20, choices=NotationType.choices, default=NotationType.STAFF
    )
    voice_part = models.CharField(
        max_length=20, choices=VoicePart.choices, default=VoicePart.FULL
    )
    liturgical_category = models.CharField(
        max_length=60,
        blank=True,
        help_text="e.g., Entrance, Offertory, Communion, Marian, Easter, Christmas",
    )
    key_signature = models.CharField(max_length=40, blank=True, help_text="e.g., F Major")
    tempo = models.CharField(max_length=40, blank=True, help_text="e.g., Andante (84 BPM)")
    note_file = models.FileField(
        upload_to="music_notes/", validators=[validate_note_file]
    )
    teaching_notes = models.TextField(
        blank=True,
        help_text="Trainer instructions, dynamics, breathing marks, or rehearsal tips",
    )
    download_count = models.PositiveIntegerField(default=0)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="uploaded_notes",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.get_notation_type_display()})"


class EventRSVP(models.Model):
    event = models.ForeignKey(
        Event, on_delete=models.CASCADE, related_name="rsvps"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="event_rsvps",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("event", "user")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} → {self.event}"


class SavedItem(models.Model):
    class ItemType(models.TextChoices):
        RECORDING = "recording", "Music Recording"
        VIDEO = "video", "Music Video"
        NOTE = "note", "Music Note"
        IMAGE = "image", "Choir Image"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_items",
    )
    item_type = models.CharField(max_length=20, choices=ItemType.choices)
    object_id = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "item_type", "object_id")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} saved {self.item_type}#{self.object_id}"

