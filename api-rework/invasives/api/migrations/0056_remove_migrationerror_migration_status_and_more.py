from django.db import migrations, models
import django.db.models.deletion


def clear_table(apps, schema_editor):
    MigrationError = apps.get_model("api", "MigrationError")
    MigrationError.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0055_create_system_user"),
    ]

    operations = [
        migrations.RunPython(clear_table, reverse_code=migrations.RunPython.noop),
        migrations.RemoveField(
            model_name="migrationerror",
            name="migration_status",
        ),
        migrations.AddField(
            model_name="activitymodificationrecord",
            name="remarks",
            field=models.TextField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="migrationerror",
            name="activity_id",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                to="api.activity",
            ),
        ),
        migrations.AlterField(
            model_name="activitymodificationrecord",
            name="date",
            field=models.DateTimeField(
                auto_now_add=True, db_comment="Date change occurred"
            ),
        ),
        migrations.DeleteModel(
            name="ActivityMigrationStatus",
        ),
    ]
