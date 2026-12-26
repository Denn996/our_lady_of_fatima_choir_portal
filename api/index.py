import json
import os
import sys
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

startup_error_detail = "The API server could not start."


def startup_error_app(environ, start_response):
    detail = startup_error_detail
    for secret in (os.getenv("DATABASE_URL", ""), os.getenv("SECRET_KEY", "")):
        if secret:
            detail = detail.replace(secret, "[REDACTED]")
    body = json.dumps(
        {
            "code": "DJANGO_STARTUP_ERROR",
            "message": detail,
        }
    ).encode("utf-8")
    start_response(
        "500 Internal Server Error",
        [
            ("Content-Type", "application/json"),
            ("Content-Length", str(len(body))),
        ],
    )
    return [body]


app = startup_error_app

try:
    import django
    import django.core.management
    from django.core.wsgi import get_wsgi_application

    django.setup()
    django.core.management.call_command("migrate", interactive=False, verbosity=0)
    app = get_wsgi_application()
except Exception as exc:
    startup_error_detail = f"{type(exc).__name__}: {exc}"
    print(
        f"Django serverless startup failed: {type(exc).__name__}: {exc}",
        file=sys.stderr,
    )
