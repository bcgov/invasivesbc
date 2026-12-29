from django.contrib.gis.geos import Point
from django.test import TestCase

from api.models.iapp import IAPPSite


def transform_to_albers(geometry: Point) -> Point:
    albers = geometry.clone()
    albers.transform(3005)
    return albers


class IAPPSiteAlbersTests(TestCase):
    def assert_albers_matches_geometry(self, site: IAPPSite) -> None:
        expected = transform_to_albers(site.geometry)
        self.assertEqual(site.albers.srid, 3005)
        self.assertAlmostEqual(site.albers.x, expected.x, places=1)
        self.assertAlmostEqual(site.albers.y, expected.y, places=1)

    def test_create_and_save_geometry_update_transform_albers(self):
        site = IAPPSite(
            site_id=101,
            protected=False,
            geometry=Point(-123.1, 49.25, srid=4326),
        )
        site.save()
        self.assert_albers_matches_geometry(site)

        site.geometry = Point(-120.0, 50.0, srid=4326)
        site.save(update_fields=["geometry"])
        site.refresh_from_db()
        self.assert_albers_matches_geometry(site)

    def test_queryset_geometry_update_transforms_albers(self):
        IAPPSite.objects.create(
            site_id=102,
            protected=False,
            geometry=Point(-123.1, 49.25, srid=4326),
        )

        IAPPSite.objects.filter(pk=102).update(geometry=Point(-120.0, 50.0, srid=4326))
        self.assert_albers_matches_geometry(IAPPSite.objects.get(pk=102))

    def test_null_geometry_keeps_albers_null(self):
        site = IAPPSite.objects.create(site_id=103, protected=False, geometry=None)
        self.assertIsNone(site.albers)

        IAPPSite.objects.filter(pk=103).update(geometry=Point(-123.1, 49.25, srid=4326))
        IAPPSite.objects.filter(pk=103).update(geometry=None)
        self.assertIsNone(IAPPSite.objects.get(pk=103).albers)

    def test_albers_cannot_be_set_independently(self):
        site = IAPPSite.objects.create(
            site_id=104,
            protected=False,
            geometry=Point(-123.1, 49.25, srid=4326),
        )
        site.albers = Point(0.0, 0.0, srid=3005)
        site.save(update_fields=["albers"])

        self.assert_albers_matches_geometry(site)
