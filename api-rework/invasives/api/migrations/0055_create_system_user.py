from django.db import migrations


def create_system_user(apps, schema_editor):
    User = apps.get_model("api", "User")
    User.objects.using(schema_editor.connection.alias).get_or_create(
        subject="system",
        defaults={
            "username": "system",
            "display_name": "System",
            "is_active": False,
        },
    )


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0054_iapp_site_albers"),
    ]

    operations = [
        migrations.RunPython(create_system_user, migrations.RunPython.noop),
    ]
