from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(request):
    return JsonResponse(
        {
            "status": "ok",
            "portal": "St. Augustine Chaplaincy Catholic Church — Our Lady of Fatima Choir API",
            "database": getattr(settings, "DATABASE_ENGINE_LABEL", "unknown"),
        }
    )


urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("choir.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

admin.site.site_header = "St. Augustine Chaplaincy Catholic Church — Choir Admin"
admin.site.site_title = "St. Augustine Chaplaincy Choir Portal"
admin.site.index_title = "Choir Management Administration"
