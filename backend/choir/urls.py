from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BookmarksView,
    BookmarkToggleView,
    ChoirImageViewSet,
    EventViewSet,
    GlobalSearchView,
    LeaderViewSet,
    MusicNoteViewSet,
    MusicRecordingViewSet,
    MusicVideoViewSet,
    PortalStatsView,
    PracticeScheduleViewSet,
)

router = DefaultRouter()
router.register(r"leaders", LeaderViewSet, basename="leaders")
router.register(r"events", EventViewSet, basename="events")
router.register(r"practice-schedules", PracticeScheduleViewSet, basename="practice-schedules")
router.register(r"recordings", MusicRecordingViewSet, basename="recordings")
router.register(r"videos", MusicVideoViewSet, basename="videos")
router.register(r"gallery", ChoirImageViewSet, basename="gallery")
router.register(r"music-notes", MusicNoteViewSet, basename="music-notes")

urlpatterns = [
    path("stats/", PortalStatsView.as_view(), name="portal-stats"),
    path("search/", GlobalSearchView.as_view(), name="global-search"),
    path("bookmarks/", BookmarksView.as_view(), name="bookmarks-list"),
    path("bookmarks/toggle/", BookmarkToggleView.as_view(), name="bookmarks-toggle"),
    path("", include(router.urls)),
]
