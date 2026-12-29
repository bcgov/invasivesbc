import logging
from django.db.models import Exists, OuterRef, Q
from django.core.management.base import BaseCommand
from api.models.activity import Activity
from api.tasks.build_csv_rows import build_csv_rows
from api.models.export.csv import CSV_EXPORT_ROW_MAP

log = logging.getLogger(__name__)

DEFAULT_CHUNK_SIZE = 500


class Command(BaseCommand):
    help = "Update any missing/out-of-date Records in the CSV Export tables."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            help="Parse legacy entries only, do not copy into new database",
            action="store_true",
        )
        parser.add_argument(
            "--clobber",
            help="Overwrite previously-migrated activities (use with caution!)",
            action="store_true",
        )
        parser.add_argument(
            "--chunk-size",
            type=int,
            default=DEFAULT_CHUNK_SIZE,
            help="Number of activity ids fetched from the database per round-trip",
        )
        parser.add_argument(
            "--restrict-to-subtype",
            default=None,
            help="Restrict import to a particular subtype. Probably something like 'Activity_Observation_PlantTerrestrial'",
        )
        parser.add_argument(
            "--pk",
            nargs=None,
            type=str,
            help="The primary key (UUID identifier) of the single activity to import",
        )

    def handle(self, *args, **options):
        combined_query = Q()

        target_subtypes = CSV_EXPORT_ROW_MAP

        if options["restrict_to_subtype"]:
            subtype = options["restrict_to_subtype"]
            model = CSV_EXPORT_ROW_MAP.get(subtype)
            if not model:
                raise Exception("Invalid Subtype was provided")
            target_subtypes = {subtype: model}

        for subtype, model in target_subtypes.items():
            subtype_condition = Q(subtype=subtype)

            if not options.get("clobber", False):
                # Use subqueries rather than filtering across the reverse relation:
                # a join without distinct produces one row per export row, which
                # could queue the same activity multiple times.
                export_rows = model.objects.filter(activity_id=OuterRef("pk"))
                stale_rows = export_rows.filter(
                    last_exported__lt=OuterRef("created_timestamp")
                )
                subtype_condition &= ~Exists(export_rows) | Exists(stale_rows)
            combined_query |= subtype_condition

        if options["pk"]:
            combined_query = Q(id=options["pk"])

        qs = Activity.objects.filter(combined_query).values_list("id", flat=True)

        total = qs.count()

        if options.get("dry_run", False):
            log.info(f"[DRY RUN] would queue {total} tasks.")
        else:
            log.info(f"{total} out of date or missing records in export tables.")

            chunk_size = options["chunk_size"]
            queued: int = 0
            for pk in qs.iterator(chunk_size=chunk_size):
                build_csv_rows.delay(str(pk))
                queued += 1
                if queued % chunk_size == 0:
                    log.info(f"Queued {queued}/{total}")

            log.info(f"All ({queued}) tasks queued.")
