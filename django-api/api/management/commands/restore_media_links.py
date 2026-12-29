from dataclasses import asdict
import logging
from pprint import pformat

from api.legacy_db.db import LegacyDB
from api.models.etl import ETLRecord
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Restore missing media links"

    def add_arguments(self, parser):
        parser.add_argument(
            "--force-concurrent",
            help="Start even if an unfinished run of this task already exists",
            action="store_true",
        )
        pass

    def handle(self, *args, **options):
        record = ETLRecord.start(
            "restore_media_links",
            options,
            force_concurrent=options["force_concurrent"],
        )

        try:
            LegacyDB.restore_media_links()
            record.save()
        finally:
            record.finish()
