from django.db import models
from django.db.models.deletion import CASCADE


class MigrationError(models.Model):
    id = models.BigAutoField(primary_key=True)

    activity_id = models.ForeignKey("Activity", null=False, on_delete=CASCADE)

    reason = models.TextField(blank=False, null=False)

    extended_status = models.TextField(blank=True, null=True)

    class Meta:
        db_table = '"etl"."activity_migration_error"'
