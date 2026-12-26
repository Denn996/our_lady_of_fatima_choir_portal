from django.core.files.base import ContentFile
from django.core.files.storage import Storage


class DatabaseMediaStorage(Storage):
    def _stored_media(self):
        from choir.models import StoredMedia

        return StoredMedia

    def exists(self, name):
        return self._stored_media().objects.filter(name=name).exists()

    def _open(self, name, mode="rb"):
        stored = self._stored_media().objects.filter(name=name).first()
        if not stored:
            raise FileNotFoundError(name)
        return ContentFile(bytes(stored.content), name=name)

    def _save(self, name, content):
        from choir.models import StoredMedia

        data = content.read()
        StoredMedia.objects.update_or_create(
            name=name,
            defaults={
                "content": data,
                "content_type": getattr(content, "content_type", "") or "",
                "size": len(data),
            },
        )
        return name

    def delete(self, name):
        self._stored_media().objects.filter(name=name).delete()

    def size(self, name):
        stored = self._stored_media().objects.filter(name=name).first()
        if not stored:
            raise FileNotFoundError(name)
        return stored.size

    def url(self, name):
        from urllib.parse import quote

        return f"/media/{quote(name.lstrip('/'))}"
