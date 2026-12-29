from django.db import models

from api.models.mixins.temporal_association import NonExclusiveTemporalAssociation
from api.protocol.activity.validators.pac_number import (
    PAC_NUMBER_MAX_LENGTH,
    pac_number_validator,
)


class PACNumber(NonExclusiveTemporalAssociation):
    """
    Represents a temporal association between a User and a Pesticide
    Applicator Certificate (PAC) number. A user may hold multiple
    concurrently valid PAC numbers.
    """

    id = models.BigAutoField(primary_key=True)
    number = models.CharField(
        max_length=PAC_NUMBER_MAX_LENGTH,
        unique=False,
        validators=[pac_number_validator],
        db_comment="PAC (Pesticide Applicator Certificate) number",
    )

    class Meta:
        db_table = '"authentication"."pac_number"'

    def __str__(self):
        return self.number
