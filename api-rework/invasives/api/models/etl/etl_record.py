from api.models.auth import historical_user_name
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

import socket


class ETLRecord(models.Model):
    """
    a record of an ETL process being called
    """

    id = models.BigAutoField(primary_key=True)

    task_name = models.TextField(
        blank=False, null=False
    )  # EG import_iapp, import_activities

    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    finished = models.DateTimeField(null=True, blank=True)

    opts = models.JSONField(
        null=True,
        blank=True,
        db_comment="dict of options passed to the ETL process",
    )

    total = models.PositiveIntegerField(
        null=True, blank=True, db_comment="Number of records to process, if known"
    )
    processed = models.PositiveIntegerField(
        null=True,
        blank=True,
        db_comment="Number of records actually processed. May be updated during processing.",
    )

    stats = models.JSONField(null=True, blank=True, db_comment="stats dict")

    host = models.TextField(
        default=socket.gethostname(), db_comment="The host that started the process"
    )

    def finish(self):
        self.finished = timezone.now()
        self.save(update_fields=["finished", "updated"])

    class Meta:
        db_table = '"etl"."etl_record"'

        constraints = [
            models.CheckConstraint(
                condition=Q(finished__isnull=True) | Q(finished__gt=F("created")),
                name="etl_record_finished_after_created",
            )
        ]
