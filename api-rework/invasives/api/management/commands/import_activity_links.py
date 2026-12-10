import logging
from dataclasses import asdict
from pprint import pformat

from django.core.management.base import BaseCommand

from api.legacy_db.db import LegacyDB
from api.models.etl import ETLRecord


class Command(BaseCommand):
    help = "Simulate or perform a activity linkages on previously-imported activities"

    def add_arguments(self, parser):
        parser.add_argument(
            "--force-concurrent",
            help="Start even if an unfinished run of this task already exists",
            action="store_true",
        )
        parser.add_argument(
            "--skip-autofill",
            help="Skip post-commit form autofill when saving linked activities",
            action="store_true",
        )

    def handle(self, *args, **options):
        record = ETLRecord.start(
            "import_activity_links",
            options,
            force_concurrent=options["force_concurrent"],
        )

        try:
            stats = LegacyDB.migrate_links(skip_autofill=options["skip_autofill"])
            logging.info(pformat(stats))
            record.processed = stats.attempted
            record.stats = asdict(stats)
            record.save()
        finally:
            record.finish()
