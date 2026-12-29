from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0056_remove_migrationerror_migration_status_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="etlrecord",
            name="stale_warning_suppressed",
            field=models.BooleanField(
                db_comment="Stale warning acknowledged; ignored by the concurrency check",
                default=False,
            ),
        ),
    ]
