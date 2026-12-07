import logging

from django.core.management.base import BaseCommand
from django.db.models import OuterRef, Subquery, Model
from api.models.iapp import (
    IAPPChemicalMonitoring,
    IAPPChemicalTreatment,
    IAPPBiologicalMonitoring,
    IAPPBiologicalTreatment,
    IAPPMechanicalMonitoring,
    IAPPMechanicalTreatment,
)


def make_subq(model: Model):
    return model.objects.filter(
        site_id=OuterRef("site_id"), treatment_date=OuterRef("treatment_date")
    ).values("pk")[:1]


class Command(BaseCommand):
    help = "Form FK links for IAPP monitoring records with treatment records"

    def handle(self, *args, **options):
        IAPPChemicalMonitoring.objects.filter(treatment__isnull=True).update(
            treatment=Subquery(make_subq(model=IAPPBiologicalTreatment))
        )
        IAPPBiologicalMonitoring.objects.filter(treatment__isnull=True).update(
            treatment=Subquery(make_subq(model=IAPPChemicalTreatment))
        )
        IAPPMechanicalMonitoring.objects.filter(treatment__isnull=True).update(
            treatment=Subquery(make_subq(model=IAPPMechanicalTreatment))
        )
