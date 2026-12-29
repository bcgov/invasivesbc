from django.core.management.base import BaseCommand

from api.models.etl import ETLRecord


class Command(BaseCommand):
    help = "acknowledge ETL records that never finished (maybe they crashed, or the node was restarted)"

    def add_arguments(self, parser):
        parser.add_argument(
            "--include-in-progress",
            help="Also act on records that were updated within the last hour",
            action="store_true",
        )

    def handle(self, *args, **options):
        records = ETLRecord.objects.probably_stale()
        if options["include_in_progress"]:
            records = records | ETLRecord.objects.probably_in_progress()

        for record in records.order_by("created"):
            logging.info(record.describe())

        count = records.count()
        records.update(stale_warning_suppressed=True)
        logging.info(f"Flagged {count} record(s) as acknowledged")
