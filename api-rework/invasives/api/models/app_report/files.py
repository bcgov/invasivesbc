from api.models.auth import User
from django.db import models
from api.models.enums import FileStatus


class File(models.Model):
    mime_type = models.CharField(max_length=255)
    name = models.CharField(max_length=255)
    relative_path = models.CharField(max_length=255)
    uploaded_by = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(choices=FileStatus, default=FileStatus.Quarantined.value)

    class Meta:
        db_table = '"app_report"."files"'
