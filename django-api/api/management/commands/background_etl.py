import logging

from api.tasks import run_full_etl
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Queue the full ETL process to run in the background (via Celery)"

    def add_arguments(self, parser):
        parser.add_argument(
            "--clobber",
            help="Overwrite previously-migrated activities (use with caution!)",
            action="store_true",
        )
        parser.add_argument(
            "--skip-autofill",
            help="Skip post-commit form autofill for imported activities",
            action="store_true",
        )

    def handle(self, *args, **options):
        task = run_full_etl.delay(
            clobber=options["clobber"], skip_autofill=options["skip_autofill"]
        )
        logging.info(f"Task started -- ID {task}")
