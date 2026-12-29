from django.db import models
from api.models.activity import RepeatedFormData, DraftRepeatedFormData
from api.protocol.activity.validators.pac_number import (
    PAC_NUMBER_MAX_LENGTH,
    pac_number_validator,
)


class ParticipantMixin(models.Model):
    name = models.CharField(max_length=64)
    pac_number = models.CharField(
        max_length=PAC_NUMBER_MAX_LENGTH,
        blank=True,
        null=True,
        validators=[pac_number_validator],
        db_comment="Pesticide Application Number (if applicable)",
    )

    class Meta:
        abstract = True


class Participant(ParticipantMixin, RepeatedFormData):

    class Meta:
        db_table = '"activity"."participant"'
        db_table_comment = "A Participant is any individual who participated in an activity. They may not be an application user"
        ordering = ["name"]


class DraftParticipant(ParticipantMixin, DraftRepeatedFormData):
    name = models.CharField(max_length=64, blank=True, null=True)
    pac_number = models.CharField(
        max_length=PAC_NUMBER_MAX_LENGTH,
        blank=True,
        null=True,
        validators=[pac_number_validator],
        db_comment="Pesticide Application Number (if applicable)",
    )

    class Meta:
        db_table = '"draft_activity"."participant"'
        db_table_comment = "A Participant is any individual who participated in an activity. They may not be an application user"
        ordering = ["name"]
