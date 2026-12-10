from dataclasses import asdict
import logging
from pprint import pformat

from api.legacy_db.db import LegacyDB
from api.models.etl import ETLRecord
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Simulate or perform a migration of application users"

    def add_arguments(self, parser):
        parser.add_argument(
            "--force-concurrent",
            help="Start even if an unfinished run of this task already exists",
            action="store_true",
        )
        parser.add_argument(
            "--dry-run",
            help="Parse legacy users only, do not copy into new database",
            action="store_true",
        )
        pass

    def handle(self, *args, **options):
        record = ETLRecord.start(
            "import_users",
            options,
            force_concurrent=options["force_concurrent"],
        )

        try:
            stats = LegacyDB.migrate_users(dry_run=options["dry_run"])

            logging.info(pformat(stats))
            record.processed = stats.attempted
            record.stats = asdict(stats)
            record.save()
        finally:
            record.finish()
