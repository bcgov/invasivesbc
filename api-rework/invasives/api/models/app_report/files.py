from api.models.auth import User
from django.db import models


class File(models.Model):
    mime_type = models.CharField(max_length=255)
    name = models.CharField(max_length=255)
    relative_path = models.CharField(max_length=255)
    uploaded_by = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = '"app_report"."files"'
