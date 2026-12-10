from api.models import IAPPSite, IAPPSiteSelection
from django.core.management.base import BaseCommand, CommandError
from api.models.activity import Activity, DraftActivity
from api.models.migrator import ActivityPendingLink, MigrationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction


class Command(BaseCommand):
    help = "Delete activities, drafts, ETL errors and links."

    def add_arguments(self, parser):
        parser.add_argument(
            "--confirm",
            action="store_true",
            help="Confirm irreversible deletion of activity data.",
        )

    def handle(self, *args, **options):
        if not options["confirm"]:
            raise CommandError("This deletes activity and code data. Pass --confirm.")

        with transaction.atomic():
            MigrationError.objects.all().delete()
            ActivityPendingLink.objects.all().delete()
            DraftActivity.all_objects.all().delete()
            Activity.all_objects.all().delete()
            IAPPSiteSelection.objects.all().delete()
            IAPPSite.objects.all().delete()

        self.stdout.write(self.style.SUCCESS("ETL data reset complete."))
