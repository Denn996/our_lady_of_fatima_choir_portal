from django.contrib import admin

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


@admin.register(Leader)
class LeaderAdmin(admin.ModelAdmin):
    list_display = ("full_name", "title", "term", "voice_part", "display_order", "is_current")
    list_filter = ("is_current", "term")
    search_fields = ("full_name", "title")
    list_editable = ("display_order", "is_current")


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "event_date", "venue", "is_pinned", "is_published")
    list_filter = ("category", "is_pinned", "is_published")
    search_fields = ("title", "venue", "description")
    list_editable = ("is_pinned", "is_published")


@admin.register(PracticeSchedule)
class PracticeScheduleAdmin(admin.ModelAdmin):
    list_display = ("day_of_week", "start_time", "end_time", "venue", "focus", "is_active")
    list_filter = ("day_of_week", "is_active")
    list_editable = ("is_active",)


@admin.register(MusicRecording)
class MusicRecordingAdmin(admin.ModelAdmin):
    list_display = ("title", "composer", "category", "voice_focus", "download_count", "is_featured")
    list_filter = ("category", "voice_focus", "is_featured")
    search_fields = ("title", "composer")


@admin.register(MusicVideo)
class MusicVideoAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "shoot_date", "location", "download_count", "is_featured")
    list_filter = ("category", "is_featured")
    search_fields = ("title", "description", "location")


@admin.register(ChoirImage)
class ChoirImageAdmin(admin.ModelAdmin):
    list_display = ("title", "album", "taken_date", "location", "download_count")
    list_filter = ("album",)
    search_fields = ("title", "caption", "location")


@admin.register(MusicNote)
class MusicNoteAdmin(admin.ModelAdmin):
    list_display = ("title", "composer", "notation_type", "voice_part", "key_signature", "download_count")
    list_filter = ("notation_type", "voice_part")
    search_fields = ("title", "composer", "liturgical_category")


@admin.register(EventRSVP)
class EventRSVPAdmin(admin.ModelAdmin):
    list_display = ("event", "user", "created_at")


@admin.register(SavedItem)
class SavedItemAdmin(admin.ModelAdmin):
    list_display = ("user", "item_type", "object_id", "created_at")
    list_filter = ("item_type",)

