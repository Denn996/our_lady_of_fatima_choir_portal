import os

from django.core.files.base import ContentFile
from django.core.files.storage import Storage


class S3MediaStorage(Storage):
    def __init__(self):
        import boto3
        from botocore.config import Config

        self.bucket_name = os.getenv("AWS_STORAGE_BUCKET_NAME", "uploads")
        self.client = boto3.client(
            "s3",
            endpoint_url=os.getenv("AWS_ENDPOINT_URL_S3"),
            region_name=os.getenv("AWS_REGION"),
            aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
            config=Config(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
            ),
        )

    def exists(self, name):
        try:
            self.client.head_object(Bucket=self.bucket_name, Key=name)
            return True
        except self.client.exceptions.ClientError:
            return False

    def _open(self, name, mode="rb"):
        response = self.client.get_object(Bucket=self.bucket_name, Key=name)
        content = response["Body"].read()
        return ContentFile(content, name=name)

    def _save(self, name, content):
        data = content.read()
        content_type = getattr(content, "content_type", "") or "application/octet-stream"
        self.client.put_object(
            Bucket=self.bucket_name,
            Key=name,
            Body=data,
            ContentType=content_type,
            ContentLength=len(data),
        )
        return name

    def delete(self, name):
        self.client.delete_object(Bucket=self.bucket_name, Key=name)

    def size(self, name):
        response = self.client.head_object(Bucket=self.bucket_name, Key=name)
        return response["ContentLength"]

    def url(self, name):
        return self.client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self.bucket_name, "Key": name},
            ExpiresIn=3600,
        )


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
