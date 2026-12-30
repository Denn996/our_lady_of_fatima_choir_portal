from django.core.management.base import BaseCommand

from config.storage import S3MediaStorage
from choir.models import StoredMedia


class Command(BaseCommand):
    help = "Move database-backed media into configured Neon Object Storage."

    def add_arguments(self, parser):
        parser.add_argument(
            "--delete",
            action="store_true",
            help="Delete database copies after a successful upload.",
        )

    def handle(self, *args, **options):
        storage = S3MediaStorage()
        migrated = 0

        for stored in StoredMedia.objects.iterator():
            storage.client.put_object(
                Bucket=storage.bucket_name,
                Key=stored.name,
                Body=bytes(stored.content),
                ContentType=stored.content_type or "application/octet-stream",
                ContentLength=stored.size,
            )
            migrated += 1
            if options["delete"]:
                stored.delete()

        self.stdout.write(
            self.style.SUCCESS(f"Moved {migrated} media file(s) to {storage.bucket_name}.")
        )
