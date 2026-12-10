from abc import ABC
from geojson_pydantic import Point
import json
from ninja import ModelSchema, Schema
from pydantic import ConfigDict, Field
from typing import List, Optional
import uuid
from api.permissions.activity_access import filter_activities_by_access

from api.models.activity import (
    Activity,
    DraftActivity,
    Jurisdiction,
    ProjectCode,
    FundingAgency,
    Employer,
    Participant,
    UploadedImage,
    DraftJurisdiction,
    DraftProjectCode,
    DraftFundingAgency,
    DraftEmployer,
    DraftParticipant,
    DraftUploadedImage,
)
from api.utils.s3_media_files import S3MediaFiles


class JurisdictionOut(Schema):
    jurisdiction: Optional[str]
    percent_covered: Optional[int] = None

    @staticmethod
    def resolve_jurisdiction(obj):
        return obj.jurisdiction.code if obj.jurisdiction else None


class LinkedActivityOut(Schema):
    label: str
    full: uuid.UUID = Field(..., alias="id")

    @staticmethod
    def resolve_label(obj: Activity):
        usr = obj.creating_user.moniker
        return f"{obj.short_id} | {obj.date} | {usr}"


class ProjectOut(Schema):
    description: Optional[str] = None


class FundingAgencyOut(Schema):
    invasive_species_agency_code: Optional[str]

    @staticmethod
    def resolve_invasive_species_agency_code(obj):
        return obj.agency.code if obj.agency else None


class EmployerOut(Schema):
    employer: Optional[str]

    @staticmethod
    def resolve_employer(obj):
        return obj.employer.code if obj.employer else None


class ParticipantOut(Schema):
    name: Optional[str] = None
    pac_number: Optional[int] = None

    @staticmethod
    def resolve_pac_number(obj):
        try:
            if obj.pac_number:
                return int(obj.pac_number)
        except Exception:
            pass
        return None


class UploadedImageOut(Schema):
    encoded_file: Optional[str] = None
    file_name: str
    description: Optional[str] = None

    @staticmethod
    def resolve_encoded_file(obj: UploadedImage):
        try:
            return S3MediaFiles().get_b64_encoded_image(file_name=obj.file_name)
        except Exception as e:
            return None


class BaseRecordOut(ModelSchema, ABC):
    model_config = ConfigDict(arbitrary_types_allowed=True)
    centroid: Point
    employer: List[EmployerOut]
    funding_agencies: List[FundingAgencyOut]
    jurisdictions: List[JurisdictionOut]
    linked_activities: List[LinkedActivityOut]
    media: List[UploadedImageOut]
    participants: List[ParticipantOut]
    projects: List[ProjectOut]
    shape: dict

    class Meta:
        model = Activity
        fields = (
            "short_id",
            "id",
            "created_by",
            "form_status",
            "linked_activities",
            "type",
            "access_description",
            "comment",
            "date",
            "area_m",
            "latitude",
            "longitude",
            "utm_zone",
            "utm_easting",
            "utm_northing",
            "location_description",
        )

    @staticmethod
    def resolve_centroid(obj: Activity):
        return json.loads(
            obj.shape.transform(4326, clone=True).point_on_surface.geojson
        )

    @staticmethod
    def resolve_employer(obj: Activity):
        return Employer.objects.filter(
            activity_data_record__activity_id=obj.id
        ).select_related("employer")

    @staticmethod
    def resolve_funding_agencies(obj: Activity):
        return FundingAgency.objects.filter(
            activity_data_record__activity_id=obj.id
        ).select_related("agency")

    @staticmethod
    def resolve_jurisdictions(obj: Activity):
        return Jurisdiction.objects.filter(
            activity_data_record__activity_id=obj.id
        ).select_related("jurisdiction")

    @staticmethod
    def resolve_linked_activities(obj: Activity, context):
        return filter_activities_by_access(
            obj.linked_activities.all(), context["request"].auth
        )

    @staticmethod
    def resolve_media(obj: Activity):
        return UploadedImage.objects.filter(activity_data_record__activity_id=obj.id)

    @staticmethod
    def resolve_participants(obj: Activity):
        return Participant.objects.filter(activity_data_record__activity_id=obj.id)

    @staticmethod
    def resolve_projects(obj: Activity):
        return ProjectCode.objects.filter(activity_data_record__activity_id=obj.id)

    @staticmethod
    def resolve_shape(obj: Activity):
        geojson_py_object = json.loads(
            obj.computed_tile_shape.transform(4326, clone=True).geojson
        )

        if geojson_py_object["type"] == "Feature":
            return geojson_py_object

        feature_object = {
            "type": "Feature",
            "geometry": geojson_py_object,
            "properties": {"id": obj.short_id},
        }

        if obj.shape_radius is not None:
            feature_object["properties"]["radius"] = obj.shape_radius

        return feature_object

    @staticmethod
    def resolve_subtype_data(obj: Activity):
        return obj


class DraftBaseRecordOut(BaseRecordOut, ABC):
    shape: Optional[dict] = None
    centroid: Optional[Point] = None

    class Meta(BaseRecordOut.Meta):
        model = DraftActivity

    @staticmethod
    def resolve_centroid(obj: DraftActivity):
        if not obj.shape:
            return None
        return json.loads(
            obj.shape.transform(4326, clone=True).point_on_surface.geojson
        )

    @staticmethod
    def resolve_employer(obj: DraftActivity):
        return DraftEmployer.objects.filter(
            activity_data_record__activity_id=obj.id
        ).select_related("employer")

    @staticmethod
    def resolve_funding_agencies(obj: DraftActivity):
        return DraftFundingAgency.objects.filter(
            activity_data_record__activity_id=obj.id
        ).select_related("agency")

    @staticmethod
    def resolve_jurisdictions(obj: DraftActivity):
        return DraftJurisdiction.objects.filter(
            activity_data_record__activity_id=obj.id
        ).select_related("jurisdiction")

    @staticmethod
    def resolve_linked_activities(obj: DraftActivity, context):
        return filter_activities_by_access(
            obj.linked_activities.all(), context["request"].auth
        )

    @staticmethod
    def resolve_media(obj: DraftActivity):
        return DraftUploadedImage.objects.filter(
            activity_data_record__activity_id=obj.id
        )

    @staticmethod
    def resolve_participants(obj: DraftActivity):
        return DraftParticipant.objects.filter(activity_data_record__activity_id=obj.id)

    @staticmethod
    def resolve_projects(obj: DraftActivity):
        return DraftProjectCode.objects.filter(activity_data_record__activity_id=obj.id)

    @staticmethod
    def resolve_shape(obj: DraftActivity):
        if not obj.shape:
            return None

        geojson_py_object = json.loads(
            obj.computed_tile_shape.transform(4326, clone=True).geojson
        )

        if geojson_py_object["type"] == "Feature":
            return geojson_py_object

        feature_object = {
            "type": "Feature",
            "geometry": geojson_py_object,
            "properties": {"id": obj.short_id},
        }

        if obj.shape_radius is not None:
            feature_object["properties"]["radius"] = obj.shape_radius

        return feature_object

    @staticmethod
    def resolve_subtype_data(obj: DraftActivity):
        return obj
