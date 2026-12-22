import django.contrib.gis.db.models.fields
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0053_alter_adjacentlandusecode_full_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="iappsite",
            name="albers",
            field=django.contrib.gis.db.models.fields.GeometryField(
                blank=True,
                editable=False,
                null=True,
                spatial_index=True,
                srid=3005,
            ),
        ),
        migrations.RunSQL(
            sql="""
                CREATE OR REPLACE FUNCTION iapp.set_site_albers_from_geometry()
                RETURNS trigger AS $$
                BEGIN
                    NEW.albers = ST_Transform(NEW.geometry, 3005);
                    RETURN NEW;
                END;
                $$ LANGUAGE plpgsql;

                CREATE TRIGGER site_albers_from_geometry
                BEFORE INSERT OR UPDATE ON "iapp"."site"
                FOR EACH ROW
                EXECUTE FUNCTION iapp.set_site_albers_from_geometry();
            """,
            reverse_sql="""
                DROP TRIGGER IF EXISTS site_albers_from_geometry
                ON "iapp"."site";
                DROP FUNCTION IF EXISTS iapp.set_site_albers_from_geometry();
            """,
        ),
        migrations.RunSQL(
            sql="""
                UPDATE "iapp"."site"
                SET albers = ST_Transform(geometry, 3005)
                WHERE albers IS DISTINCT FROM ST_Transform(geometry, 3005);
            """,
            reverse_sql=migrations.RunSQL.noop,
        ),
    ]
