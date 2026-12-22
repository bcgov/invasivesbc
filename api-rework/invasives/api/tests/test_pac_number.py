from types import SimpleNamespace

from django.test import SimpleTestCase
from pydantic import ValidationError

from api.legacy_db.model_serializer import LegacyActivityPersons
from api.protocol.activity.plant_subtypes.base_form_schema import DraftParticipant
from api.protocol.activity.plants_out.subtypes.base import ParticipantOut
from api.serializers.common.participant import ParticipantSerializer

VALID = ["", "None", "0", "0012345", "1234567890123456"]
INVALID = ["12a45", "-1", "1.5", "12 34", "none", "12345678901234567"]


class PACNumberNinjaInTests(SimpleTestCase):
    def test_accepts_valid_values(self):
        for value in VALID:
            with self.subTest(value=value):
                DraftParticipant(name="x", pac_number=value)

    def test_rejects_invalid_values(self):
        for value in INVALID:
            with self.subTest(value=value):
                with self.assertRaises(ValidationError):
                    DraftParticipant(name="x", pac_number=value)

    def test_trims_and_preserves_leading_zeros(self):
        p = DraftParticipant(name="x", pac_number="  007  ")
        self.assertEqual(p.pac_number, "007")

    def test_int_input_coerced_to_string(self):
        self.assertEqual(DraftParticipant(name="x", pac_number=123).pac_number, "123")


class PACNumberNinjaOutTests(SimpleTestCase):
    def test_stored_string_returned_verbatim(self):
        for value in ["007", "None", ""]:
            with self.subTest(value=value):
                out = ParticipantOut.from_orm(
                    SimpleNamespace(name="x", pac_number=value)
                )
                self.assertEqual(out.pac_number, value)


class PACNumberDRFTests(SimpleTestCase):
    def test_accepts_valid_values(self):
        for value in VALID:
            with self.subTest(value=value):
                s = ParticipantSerializer(data={"name": "x", "pac_number": value})
                s.is_valid()
                self.assertNotIn("pac_number", s.errors)

    def test_rejects_invalid_values(self):
        for value in INVALID:
            with self.subTest(value=value):
                s = ParticipantSerializer(data={"name": "x", "pac_number": value})
                s.is_valid()
                self.assertIn("pac_number", s.errors)

    def test_trims_whitespace(self):
        s = ParticipantSerializer(data={"name": "x", "pac_number": " 007 "})
        s.is_valid()
        self.assertEqual(s.validated_data["pac_number"], "007")


class PACNumberLegacyTests(SimpleTestCase):
    def test_missing_license_stays_none(self):
        self.assertIsNone(LegacyActivityPersons(person_name="x").applicator_license)

    def test_int_license_stringified(self):
        self.assertEqual(
            LegacyActivityPersons(
                person_name="x", applicator_license=42
            ).applicator_license,
            "42",
        )
