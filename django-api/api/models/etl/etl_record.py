from api.models.auth import historical_user_name
from django.core.management.base import CommandError
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

import logging
import socket
from datetime import timedelta

STALE_AFTER = timedelta(hours=1)


def current_hostname() -> str:
    """Evaluated per-row at runtime, not once at import (keeps migrations stable)."""
    return socket.gethostname()


class ETLRecordQuerySet(models.QuerySet):
    def unfinished(self):
        return self.filter(finished__isnull=True)

    def probably_in_progress(self):
        return self.unfinished().filter(updated__gt=timezone.now() - STALE_AFTER)

    def probably_stale(self):
        return self.unfinished().filter(updated__lte=timezone.now() - STALE_AFTER)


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
        default=current_hostname, db_comment="The host that started the process"
    )

    stale_warning_suppressed = models.BooleanField(
        default=False,
        db_comment="Stale warning acknowledged; ignored by the concurrency check",
    )

    objects = ETLRecordQuerySet.as_manager()

    @property
    def state(self):
        if self.finished is not None:
            return "finished"
        if self.updated > timezone.now() - STALE_AFTER:
            return "probably in progress"
        return "probably stale"

    def describe(self):
        return (
            f"ETLRecord {self.id} ({self.task_name}) on host {self.host}: "
            f"{self.state}, started {self.created:%Y-%m-%d %H:%M:%S %Z}, "
            f"last updated {self.updated:%Y-%m-%d %H:%M:%S %Z}, "
            f"processed {self.processed}/{self.total}"
        )

    @classmethod
    def start(cls, task_name, opts, force_concurrent=False):
        """
        Create a record for a new run, refusing if an unacknowledged
        in-progress or stale record of the same task exists.
        """
        conflicts = list(
            cls.objects.unfinished()
            .filter(task_name=task_name, stale_warning_suppressed=False)
            .order_by("created")
        )
        if conflicts:
            details = "\n".join(f"  - {r.describe()}" for r in conflicts)
            if not force_concurrent:
                raise CommandError(
                    f"Unfinished {task_name} run(s) exist:\n{details}\n"
                    "Pass --force-concurrent to start anyway, or run "
                    "etl_purge_stale_records to tidy up."
                )
            logging.warning(
                "Starting %s concurrently with unfinished run(s):\n%s",
                task_name,
                details,
            )
        return cls.objects.create(task_name=task_name, opts=opts)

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
