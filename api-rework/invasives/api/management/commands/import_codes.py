import logging
from dataclasses import asdict
from pprint import pformat

from django.core.management.base import BaseCommand

from api.legacy_db.db import LegacyDB
from api.models.etl import ETLRecord


class Command(BaseCommand):
    help = "Simulate or perform a migration of legacy codes"

    def add_arguments(self, parser):
        parser.add_argument(
            "--force-concurrent",
            help="Start even if an unfinished run of this task already exists",
            action="store_true",
        )
        parser.add_argument(
            "--dry-run",
            help="Parse legacy codes only, do not copy into new database",
            action="store_true",
        )
        pass

    def handle(self, *args, **options):
        record = ETLRecord.start(
            "import_codes",
            options,
            force_concurrent=options["force_concurrent"],
        )

        try:
            stats = LegacyDB.migrate_codes(dry_run=options["dry_run"])
            LegacyDB.add_hardcoded_codes()
            logging.info(pformat(stats))
            record.processed = stats.attempted
            record.stats = asdict(stats)
            record.save()
        finally:
            record.finish()
