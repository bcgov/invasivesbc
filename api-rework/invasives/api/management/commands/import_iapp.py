import logging

from django.core.management.base import BaseCommand, CommandError

from api.legacy_db.db import LegacyDB
from api.models.etl import ETLRecord


class Command(BaseCommand):
    help = "Parse or migrate legacy IAPP sites"

    def add_arguments(self, parser):
        parser.add_argument(
            "--force-concurrent",
            help="Start even if an unfinished run of this task already exists",
            action="store_true",
        )
        parser.add_argument(
            "--dry-run",
            help="Parse and print legacy IAPP sites without saving",
            action="store_true",
        )
        parser.add_argument(
            "--clobber",
            help="Refresh previously migrated sites (and their child rows) instead of skipping them",
            action="store_true",
        )
        parser.add_argument("--source", choices=["all", "random-sample"], default="all")

    def handle(self, *args, **options):
        if options["clobber"] and options["dry_run"]:
            raise CommandError("--clobber cannot be used with --dry-run")

        record = ETLRecord.start(
            "import_iapp",
            options,
            force_concurrent=options["force_concurrent"],
        )

        try:
            result = LegacyDB.migrate_iapp(
                dry_run=options["dry_run"],
                clobber=options["clobber"],
                source=options["source"],
                etl_record=record,
            )
            record.processed = result.total
            record.stats = vars(result)
            record.save()
        finally:
            record.finish()
        logging.info("IAPP import run complete")
