from django.db import models
from django.db.models.deletion import CASCADE


class MigrationError(models.Model):
    id = models.BigAutoField(primary_key=True)

    activity_id = models.TextField(
        blank=False,
        null=False,
        db_comment="The ID of the record that could not be imported (not an FK since it has not been imported)",
    )

    reason = models.TextField(blank=False, null=False)

    extended_status = models.TextField(blank=True, null=True)

    etl_record = models.ForeignKey("ETLRecord", null=True, on_delete=CASCADE)

    class Meta:
        db_table = '"etl"."activity_migration_error"'
