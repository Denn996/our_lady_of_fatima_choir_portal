import io
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import FileResponse, Http404, JsonResponse
from django.urls import include, path


def health_check(request):
    return JsonResponse(
        {
            "status": "ok",
            "portal": "St. Augustine Chaplaincy Catholic Church — Our Lady of Fatima Choir API",
            "database": getattr(settings, "DATABASE_ENGINE_LABEL", "unknown"),
        }
    )


def media_file(request, path):
    from pathlib import Path

    if getattr(settings, "DATABASES", {}).get("default", {}).get("ENGINE") == "django.db.backends.postgresql":
        from choir.models import StoredMedia

        stored = StoredMedia.objects.filter(name=path).first()
        if not stored:
            raise Http404("The requested media file was not found.")
        return FileResponse(
            io.BytesIO(bytes(stored.content)),
            content_type=stored.content_type or "application/octet-stream",
        )

    media_root = Path(settings.MEDIA_ROOT).resolve()
    media_path = (media_root / path).resolve()
    if media_root not in media_path.parents or not media_path.is_file():
        raise Http404("The requested media file was not found.")
    return FileResponse(media_path.open("rb"))


urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("choir.urls")),
    path("media/<path:path>", media_file, name="media-file"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

admin.site.site_header = "St. Augustine Chaplaincy Catholic Church — Choir Admin"
admin.site.site_title = "St. Augustine Chaplaincy Choir Portal"
admin.site.index_title = "Choir Management Administration"
