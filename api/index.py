import json
import os
import sys
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

try:
    from django.core.wsgi import get_wsgi_application

    app = get_wsgi_application()
except Exception as exc:
    print(f"Django serverless startup failed: {exc}", file=sys.stderr)

    def app(environ, start_response):
        body = json.dumps(
            {
                "code": "DJANGO_STARTUP_ERROR",
                "message": "The API server could not start.",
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
