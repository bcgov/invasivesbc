import datetime
import logging
import uuid

from api.models.activity.activity_subtypes import ActivitySubtypes
from api.models.enums.activity_type import ActivityType
from api.models.enums.form_status import FormStatus
from api.models.mixins.batch import BatchInformation
from api.models.mixins.geometry import DraftGeometry, Geometry
from api.models.mixins.platform import Platform
from api.models.mixins.regional_detail import ComputedLocationFields
from api.utils.timezones import local_today
from celery import chain
from django.core.exceptions import ValidationError
from django.db import models, transaction
from django.utils import timezone

UUID_SUBSTRING_LENGTH = 8


class ActivityManager(models.Manager):
    def get_queryset(self):
        """Add global rule to filter out any deleted records from the frontend"""
        return super().get_queryset().exclude(form_status=FormStatus.Deleted)


class BaseModel(Platform, ComputedLocationFields, BatchInformation, models.Model):
    """
    Base Model for all form types.
    consumed by:
      - All IBC Activities
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    short_id = models.CharField(
        max_length=16, db_comment="User Readable formatted ID", editable=False
    )
    type = models.CharField(choices=ActivityType, db_index=True)
    subtype = models.CharField(
        choices=[(member.name, member.name) for member in ActivitySubtypes]
    )

    date = models.DateField(db_index=True)
    created_by = models.CharField(max_length=64, db_index=True)
    form_status = models.CharField(
        max_length=16, choices=FormStatus, default=FormStatus.Draft, db_index=True
    )
    access_description = models.TextField(
        max_length=16384,
        db_comment="User directions to access location",
        blank=True,
        null=True,
    )
    comment = models.TextField(max_length=16384, blank=True, null=True)
    created_timestamp = models.DateTimeField(default=timezone.now)
    received_timestamp = models.DateTimeField(default=timezone.now)

    linked_activities = models.ManyToManyField(
        "api.Activity", db_table='"activity"."linked_activities"'
    )

    migration_remarks = models.TextField(max_length=16384, blank=True, null=True)

    legacy_import = models.BooleanField(
        default=False,
        null=False,
        blank=False,
        db_comment="True if this activity was imported via an ETL command from the legacy database (false for new records)",
    )

    creating_user = models.ForeignKey(
        "User",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_comment="FK to creating user (team or other principal, eventually)",
    )

    class Meta:
        abstract = True


class Activity(
    Geometry,
    BaseModel,
    models.Model,
):

    objects = ActivityManager()

    # Bypass filter if needed for cleanup tasks.
    all_objects = models.Manager()

    class Meta:
        db_table = '"activity"."activity"'
        db_table_comment = (
            "Base fields for an activity. All records contain this information"
        )
        ordering = ["date", "received_timestamp"]
        indexes = [
            models.Index(
                fields=["type", "date"],
                name="activity_basic_date_type_idx",
            ),
            models.Index(
                fields=["subtype", "date"],
                name="activity_basic_date_sub_idx",
            ),
        ]

    def __str__(self):
        return self.short_id

    def clean(self):
        super().clean()
        for other in self.linked_activities.all():
            if other.id == self.id:
                raise ValidationError(
                    {"linked_activities": "activity cannot link to itself"}
                )

    def save(self, *args, **kwargs):
        """
        For new records, Mutate the activity ID into the ShortID For a record
        """

        # don't pass this kwarg (if it exists) to super, handle it locally
        skip_autofill = kwargs.pop("skip_autofill", False)

        if kwargs.get("update_fields"):
            # Only update fields, nothing extra needed
            return super().save(*args, **kwargs)

        if not self.short_id:
            subtype = ActivitySubtypes[self.subtype].short_id_format
            uuid_substr = str(self.id)[:UUID_SUBSTRING_LENGTH].upper()
            year = local_today().strftime("%y")
            self.short_id = f"{year}{subtype}{uuid_substr}"

        super().save(*args, **kwargs)

        if self.form_status == "Submitted" and not skip_autofill:
            # Every save registers a callback, but only the first to run at commit
            # dispatches. Multiple saves in one transaction (e.g. the legacy ETL)
            # could otherwise queue parallel duplicate task chains for this activity.
            self._on_save_tasks_dispatched = False
            transaction.on_commit(self._dispatch_on_save_tasks)

        return None

    def _dispatch_on_save_tasks(self):
        if self._on_save_tasks_dispatched:
            return
        self._on_save_tasks_dispatched = True

        from api.tasks import build_csv_rows

        if not self.computed_fields_generated:
            from api.tasks import generate_computed_activity_fields

            # Populate generated fields before building export rows
            chain(
                generate_computed_activity_fields.si(self.id),
                build_csv_rows.si(self.id),
            ).apply_async()
        else:
            build_csv_rows.apply_async((self.id,))


class ActivityDataRecord(models.Model):
    """
    Associate form data with an activity.
    This indirection is preferred because it clarifies cases where a repeated record itself contains sub-records
     (for example, some of the biocontrol types have repeated sub-records).
    """

    id = models.BigAutoField(primary_key=True)

    activity = models.ForeignKey(
        Activity,
        on_delete=models.CASCADE,
    )

    class Meta:
        db_table = '"activity"."data_record"'
        db_table_comment = "Represents a unit of form data associated with an activity (such as a participant or observation)."


class UnrepeatedFormData(models.Model):
    """
    For form data which can occur at most once per activity (eg the list of participants)

    @todo No actual checks are done at this point to confirm uniqueness of (subclass-name, activity) tuple uniqueness
    """

    activity_data_record = models.ForeignKey(
        ActivityDataRecord,
        on_delete=models.CASCADE,
    )

    class Meta:
        abstract = True


class RepeatedFormData(models.Model):
    """
    For form data which can occur multiple times per activity (eg plant observation)
    """

    activity_data_record = models.ForeignKey(
        ActivityDataRecord,
        on_delete=models.CASCADE,
    )

    class Meta:
        abstract = True


##################
# Draft Record Submissions
##################


class DraftActivity(DraftGeometry, BaseModel, models.Model):
    objects = ActivityManager()
    all_objects = models.Manager()

    access_description = models.TextField(
        max_length=16384,
        db_comment="User directions to access location",
        blank=True,
        null=True,
    )

    linked_activities = models.ManyToManyField(
        "api.Activity", db_table='"draft_activity"."linked_activities"'
    )

    class Meta:
        db_table = '"draft_activity"."activity"'
        db_table_comment = (
            "Base fields for an activity. All records contain this information"
        )
        ordering = ["date", "received_timestamp"]
        indexes = [
            models.Index(
                fields=["type", "date"],
                name="draft_activity_date_type_idx",
            ),
            models.Index(
                fields=["subtype", "date"],
                name="draft_activity_date_sub_idx",
            ),
        ]

    def __str__(self):
        return self.short_id

    def clean(self):
        super().clean()
        for other in self.linked_activities.all():
            if other.id == self.id:
                raise ValidationError(
                    {"linked_activities": "activity cannot link to itself"}
                )

    def save(self, *args, **kwargs):
        """
        For new records, Mutate the activity ID into the ShortID For a record
        """
        if not self.short_id:
            subtype = ActivitySubtypes[self.subtype].short_id_format
            uuid_substr = str(self.id)[:UUID_SUBSTRING_LENGTH].upper()
            year = local_today().strftime("%y")
            self.short_id = f"{year}{subtype}{uuid_substr}"
        super().save(*args, **kwargs)


class DraftActivityDataRecord(models.Model):
    """
    Associate form data with a draft activity.
    This indirection is preferred because it clarifies cases where a repeated record itself contains sub-records
     (for example, some of the biocontrol types have repeated sub-records).
    """

    id = models.BigAutoField(primary_key=True)

    activity = models.ForeignKey(
        DraftActivity,
        on_delete=models.CASCADE,
    )

    class Meta:
        db_table = '"draft_activity"."data_record"'
        db_table_comment = "Represents a unit of form data associated with an activity (such as a participant or observation)."


class DraftUnrepeatedFormData(models.Model):
    """
    For draft form data which can occur at most once per activity (eg the list of participants)

    @todo No actual checks are done at this point to confirm uniqueness of (subclass-name, activity) tuple uniqueness
    """

    activity_data_record = models.ForeignKey(
        DraftActivityDataRecord,
        on_delete=models.CASCADE,
    )

    class Meta:
        abstract = True


class DraftRepeatedFormData(models.Model):
    """
    For form data which can occur multiple times per activity (eg plant observation)
    """

    activity_data_record = models.ForeignKey(
        DraftActivityDataRecord,
        on_delete=models.CASCADE,
    )

    class Meta:
        abstract = True
