from django.contrib.gis.geos import GEOSGeometry
from functools import lru_cache
import json, psycopg, logging
from django.db.models import (
    F,
    Min,
    Q,
    When,
    Value,
    CharField,
    Case,
    Exists,
    OuterRef,
    Subquery,
)
from typing import List
from django.db.models.functions import Coalesce, Trim, Lower
from enum import Enum
from psycopg.rows import dict_row
from django.core.exceptions import FieldError
from api.models.activity import (
    Activity,
    ActivitySubtypes,
    DraftActivity,
    ActivityType,
    ProjectCode,
    RisoArea,
    Jurisdiction,
    Employer,
    FundingAgency,
    DraftProjectCode,
    DraftRisoArea,
    DraftJurisdiction,
    DraftEmployer,
    DraftFundingAgency,
)
from api.models.codes import PlantCode, BiocontrolAgentCode
from api.models.audits import ActivityModificationRecord
from django.db.models import QuerySet
from api.models.auth import User
from api.serializers.activity_recordset_row import (
    ActivityRecordsetRowSerializer,
    DraftActivityRecordsetRowSerializer,
)
from api.constants import uuid_regex, short_id_regex
from invasivesbc.settings import LEGACY_DB_CONNECTION_STRING

log = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _subtype_readable_map() -> dict[str, str]:
    return {m.name: m.readableFormat for m in ActivitySubtypes}


def _subtype_readable_case():
    """
    Annotation for filtering on Subtype by Readable or Coded title
    e.g. "Monitoring_Biocontrol_Release_Plant_Terrestrial" or "Biocontrol Release Monitoring"
    """
    return Case(
        *[
            When(subtype=name, then=Value(readable))
            for name, readable in _subtype_readable_map().items()
        ],
        default=F("subtype"),
        output_field=CharField(),
    )


def build_simple_subq(
    model,
    key: str = None,
    is_str: bool = True,
    min: bool = False,
    max: bool = False,
    exists: bool = False,
):
    base_q = model.objects.filter(site_id=OuterRef("pk"))

    if exists:
        return Exists(base_q)
    if not key:
        raise ValueError("No key defined")
    base_q = base_q.filter(**{f"{key}__isnull": False})

    if is_str:
        base_q = (
            base_q.annotate(_trimmed=Trim(F(key)))
            .exclude(_trimmed__isnull=True)
            .exclude(_trimmed="")
        )

    if min:
        base_q = base_q.order_by(key)
    elif max:
        base_q = base_q.order_by(f"-{key}")

    value = "_trimmed" if is_str else key
    return Subquery(base_q.values(value)[:1])


class Column(Enum):
    """Expected Columns that may be filtered on by end user"""

    ACTIVITY_ID = "short_id"
    ACTIVITY_TYPE = "activity_type"
    ACTIVITY_SUBTYPE = "activity_subtype"
    ACTIVITY_DATE = "activity_date"
    PROJECT_CODE = "project_code"
    JURISDICTION = "jurisdiction_display"
    EMPLOYERS = "employers"
    AGENCIES = "agency"
    INVASIVE_PLANT = "invasive_plant"
    PLANT_POSITIVE = "species_positive_full"
    PLANT_NEGATIVE = "species_negative_full"
    PLANT_TREATED = "species_treated_full"
    BIOCONTROL_AGENT = "species_biocontrol_full"
    CREATED_BY = "created_by"
    UPDATED_BY = "updated_by"
    RISO = "regional_invasive_species_organization_areas"
    REGIONAL_DISTRICTS = "regional_districts"
    IPMA = "invasive_plant_management_areas"
    BIOGEOCLIMATIC_ZONES = "biogeoclimatic_zones"
    ELEVATION = "elevation"
    BATCH_ID = "batch_id"
    OWNERSHIP = "ownership"
    MOTI = "moti_districts"


class FilteredActivityQueryset:
    """Helper for querying Activities across endpoints using incoming 'filterObjects'"""

    def __init__(
        self, filter_objects=None, draft_override: bool = False, user: User = None
    ):
        self.filter_objects = filter_objects or [{}]
        meta = self.filter_objects[0]

        # Determine draft status up front
        self.filter_drafts = draft_override or any(
            f.get("field") == "form_status" for f in meta.get("tableFilters", [])
        )
        self.prefix = "draft" if self.filter_drafts else ""
        self.root = self.prefix + "activitydatarecord"

        if self.filter_drafts:
            if not user:
                raise Exception("User was not provided for draft filtering.")
            self.model = DraftActivity
            self.queryset = DraftActivity.objects.filter(creating_user=user)
        else:
            self.model = Activity
            self.queryset = Activity.objects.all()

        self._is_filtered = False
        self._is_sorted = False

        # Initialize Paths mapping to avoid rebuilding dynamically
        self._init_paths()

        self.serializer_class = (
            DraftActivityRecordsetRowSerializer
            if self.filter_drafts
            else ActivityRecordsetRowSerializer
        )

    def _init_paths(self):
        """
        Dynamically create the paths necessary for filtering.
        Handles
        """
        leading_set = f"{self.root}_set__{self.prefix}"
        leading = f"{self.root}__{self.prefix}"
        self.leading = leading

        # Paths where an invasive plant record will be found
        plant_column = "invasive_plant"
        self.ALL_PLANT_PATHS = [
            f"{leading}aquaticplantobservationentry__{plant_column}",
            f"{leading}terrestrialplantobservationentries__{plant_column}",
            f"{leading}aquaticplantmechanicaltreatmententry__{plant_column}",
            f"{leading}terrestrialplantmechanicaltreatmententry__{plant_column}",
            f"{leading}terrestrialtreatmentmonitoringentry__{plant_column}",
            f"{leading}terrestrialbiocontroldispersalmonitoringentry__{plant_column}",
            f"{leading}terrestrialbiocontrolreleaseentry__{plant_column}",
            f"{leading}aquatictreatmentmonitoringentry__{plant_column}",
            f"{leading}terrestrialbiocontrolcollectionentry__{plant_column}",
            f"{leading}chemplantentryaquatic__{plant_column}",
            f"{leading}chemplantentryterrestrial__{plant_column}",
        ]

        # All Non-Observations are Treatments.
        self.TREATMENT_PATHS = self.ALL_PLANT_PATHS[2:]

        # Paths where a Biocontrol Agents will be found
        self.BIOCONTROL_PATHS = [
            f"{leading}terrestrialbiocontrolcollectionentry__biocontrol_agent",
            f"{leading}terrestrialbiocontrolreleaseentry__biocontrol_agent",
            f"{leading}terrestrialbiocontroldispersalmonitoringentry__biocontrol_agent",
        ]

        self.BASE_PREFETCH = [
            f"{leading_set}jurisdiction_set__jurisdiction",
            f"{leading_set}projectcode_set",
            f"{leading_set}fundingagency_set__agency",
            *[
                f"{self.root}_set__{path.split('__')[-2]}_set__invasive_plant"
                for path in self.ALL_PLANT_PATHS
            ],
        ]

    def __iter__(self):
        return iter(self.queryset)

    def apply_filters(self):
        if self._is_filtered:
            return self

        q_set = Q()
        q_block = Q()
        for obj in self.filter_objects:
            if raw_ids := obj.get("ids_to_filter"):
                uuids, short_ids = [], []
                for id in raw_ids:

                    if uuid_regex.match(id):
                        uuids.append(id)
                    elif short_id_regex.match(id):
                        short_ids.append(id)

                id_q = Q()
                if uuids:
                    id_q |= Q(id__in=uuids)
                if short_ids:
                    id_q |= Q(short_id__in=short_ids)
                if id_q:
                    self.queryset = self.queryset.filter(id_q)

            for f in obj.get("tableFilters", []):
                if f.get("operator2") == "OR":
                    q_set |= q_block
                    q_block = Q()
                q_block &= self._build_single_filter_q(f)
        if not q_set:
            q_set = q_block
        else:
            q_set |= q_block
        self.queryset = self.queryset.filter(q_set)

        if any(obj.get("tableFilters") for obj in self.filter_objects):
            self.queryset = self.queryset.distinct()

        self._is_filtered = True
        return self

    def select_output_format(self, fields=None):
        """
        Adjust the response of the Queryset if needed (E.g.: User only wants list of IDs)
        """
        self.apply_filters()
        if fields:
            if len(fields) == 1:
                return self.queryset.values_list(fields[0], flat=True)
            return self.queryset.values_list(*fields)
        self.queryset = self.queryset.prefetch_related(*self.BASE_PREFETCH)
        return self

    def apply_sorting(self):
        """
        Apply sorting to active Queryset. As many recordset columns are computed on the fly,
        create special annotations for the chosen column if necessary.
        """
        if self._is_sorted:
            return self

        meta = self.filter_objects[0] if self.filter_objects else {}
        order_by = "short_id"
        sort_column = meta.get("sortColumn", None)
        is_asc = meta.get("sortOrder", None) == "ASC"

        match sort_column:
            case Column.ACTIVITY_ID.value:
                order_by = "short_id"
            case Column.ACTIVITY_TYPE.value:
                order_by = "type"
            case Column.ACTIVITY_SUBTYPE.value:
                order_by = "subtype_readable"
                if order_by not in self.queryset.query.annotations:
                    self.queryset = self.queryset.annotate(
                        subtype_readable=Lower(_subtype_readable_case())
                    )
            case Column.ACTIVITY_DATE.value:
                order_by = "date"
            case Column.REGIONAL_DISTRICTS.value:
                order_by = "computed_regional_districts"
            case Column.IPMA.value:
                order_by = "computed_invasive_plant_management_areas"
            case Column.BIOGEOCLIMATIC_ZONES.value:
                order_by = "computed_biogeoclimatic_zone"
            case Column.ELEVATION.value:
                order_by = "computed_elevation_m"
            case Column.BATCH_ID.value:
                order_by = "batch_id"
            case Column.OWNERSHIP.value:
                order_by = "computed_ownership"
            case Column.MOTI.value:
                order_by = "computed_moti_districts"
            case Column.CREATED_BY.value:
                order_by = "creating_user__username"
            case Column.UPDATED_BY.value:
                if self.filter_drafts:
                    order_by = "creating_user__username"
                else:
                    order_by = "_user_sort"
                    latest_mod_username = (
                        ActivityModificationRecord.objects.filter(
                            activity_id=OuterRef("pk")
                        )
                        .order_by("-version", "-pk")
                        .annotate(_u=Lower("user__username"))
                        .values("_u")[:1]
                    )
                # Subquery returns None when there is no mod record, so fall back to creator.
                self.guarded_annotation("_latest_mod_user", query=latest_mod_username)
                self.queryset = self.queryset.annotate(
                    _user_sort=Coalesce(
                        F("_latest_mod_user"),
                        Lower("creating_user__username"),
                    )
                )
            case Column.PROJECT_CODE.value:
                model = DraftProjectCode if self.filter_drafts else ProjectCode
                order_by = "description"
                subq = self._build_simple_subq(
                    model, order_by, asc=is_asc, code_table_ref=False
                )
                self.guarded_annotation(order_by, query=subq)
            case Column.JURISDICTION.value:
                model = DraftJurisdiction if self.filter_drafts else Jurisdiction
                order_by = "jurisdiction"
                subq = self._build_simple_subq(model, order_by, asc=is_asc)
                self.guarded_annotation(order_by, query=subq)
            case Column.EMPLOYERS.value:
                model = DraftEmployer if self.filter_drafts else Employer
                order_by = "employer"
                subq = self._build_simple_subq(model, order_by, asc=is_asc)
                self.guarded_annotation(order_by, query=subq)
            case Column.AGENCIES.value:
                model = DraftFundingAgency if self.filter_drafts else FundingAgency
                order_by = "agency"
                subq = self._build_simple_subq(model, order_by, asc=is_asc)
                self.guarded_annotation(order_by, query=subq)
            case Column.INVASIVE_PLANT.value:
                order_by = "invasive_plant_sort"
                self.queryset = self.queryset.annotate(
                    invasive_plant_sort=Min(
                        Coalesce(*[F(f"{path}__full") for path in self.ALL_PLANT_PATHS])
                    )
                )

            case Column.PLANT_POSITIVE.value:
                order_by = "positive_observation"
                obs_type = "Positive"

                field = "__observation_type"
                ter_target = f"{self.leading}terrestrialplantobservationentries{field}"
                aq_target = f"{self.leading}aquaticplantobservationentry{field}"

                condition = Q(type=ActivityType.Observation.value) & (
                    Q(**{ter_target: obs_type}) | Q(**{aq_target: obs_type})
                )
                self.queryset = self.queryset.annotate(
                    positive_observation=Min(
                        Coalesce(*[F(path) for path in self.ALL_PLANT_PATHS[:2]]),
                        filter=condition,
                    )
                )

            case Column.PLANT_NEGATIVE.value:
                order_by = "negative_observation"
                obs_type = "Negative"

                field = "__observation_type"
                ter_target = f"{self.leading}terrestrialplantobservationentries{field}"
                aq_target = f"{self.leading}aquaticplantobservationentry{field}"

                condition = Q(type=ActivityType.Observation.value) & (
                    Q(**{ter_target: obs_type}) | Q(**{aq_target: obs_type})
                )
                self.queryset = self.queryset.annotate(
                    negative_observation=Min(
                        Coalesce(
                            *[F(f"{path}__full") for path in self.ALL_PLANT_PATHS[:2]]
                        ),
                        filter=condition,
                    )
                )
            case Column.PLANT_TREATED.value:
                order_by = "species_treated_sort"
                self.queryset = self.queryset.annotate(
                    species_treated_sort=Min(
                        Coalesce(
                            *[F(f"{path}__full") for path in self.ALL_PLANT_PATHS[2:]]
                        )
                    )
                )

            case Column.BIOCONTROL_AGENT.value:
                order_by = "species_biocontrol_full"
                self.queryset = self.queryset.annotate(
                    species_biocontrol_full=Min(
                        Coalesce(
                            *[F(f"{path}__full") for path in self.BIOCONTROL_PATHS]
                        )
                    )
                )

            case Column.RISO.value:
                model = DraftRisoArea if self.filter_drafts else RisoArea
                order_by = "riso_area"
                subq = self._build_simple_subq(
                    model, "organization", asc=is_asc, code_table_ref=False
                )
                self.guarded_annotation(order_by, query=subq)

        try:
            order_expr = (
                F(order_by).asc(nulls_last=True)
                if is_asc
                else F(order_by).desc(nulls_last=True)
            )
            self.queryset = self.queryset.order_by(order_expr).distinct()
        except FieldError as e:
            log.error(f"Error sorting IBC query by {sort_column}, {e}")
            self.queryset = self.queryset.order_by("-short_id")

        self._is_sorted = True
        return self

    def paginate(self, page=None, limit=None):
        meta = self.filter_objects[0] if self.filter_objects else {}
        target_page = int(page if page is not None else meta.get("page", 0))
        target_limit = int(limit if limit is not None else meta.get("limit", 10))

        start = target_page * target_limit
        self.queryset = self.queryset[start : start + target_limit]
        return self

    def _build_single_filter_q(self, f):
        field: str = f.get("field", "")
        value = f.get("filter")
        operator = f.get("operator")
        filter_type = f.get("filterType")
        is_negation: bool = operator == "DOES NOT CONTAIN"
        query = Q()

        if filter_type == "mostRecentObservation":
            return query  # Not implemented
        elif filter_type == "spatialFilterDrawn":
            try:
                if geom := f.get("geojson", {}).get("geometry"):
                    geometry = GEOSGeometry(json.dumps(geom))
                    query = Q(shape__intersects=geometry)
            except Exception:
                log.error("[spatialFilterDrawn]", exc_info=True)
        elif filter_type == "spatialFilterUploaded":
            try:
                with psycopg.connect(
                    LEGACY_DB_CONNECTION_STRING, row_factory=dict_row
                ) as conn:
                    with conn.cursor() as cursor:
                        cursor.execute(
                            "SELECT geog FROM admin_defined_shapes WHERE id = %s LIMIT 1;",
                            (value,),
                        )
                        result = cursor.fetchone()
                        if geog := result["geog"]:
                            query = Q(shape__intersects=GEOSGeometry(geog))
            except Exception:
                log.error("[spatialFilterUploaded]", exc_info=True)
        elif not value:
            return Q()
        else:
            match field:
                case Column.INVASIVE_PLANT.value:
                    query = self._build_plant_q(self.ALL_PLANT_PATHS, value)
                case Column.PLANT_TREATED.value:
                    query = self._build_plant_q(self.TREATMENT_PATHS, value)
                case Column.PLANT_POSITIVE.value:
                    query = self._build_plant_q(
                        self.ALL_PLANT_PATHS[:2], value, obs_type="Positive"
                    )
                case Column.PLANT_NEGATIVE.value:
                    query = self._build_plant_q(
                        self.ALL_PLANT_PATHS[:2], value, obs_type="Negative"
                    )
                case Column.BIOCONTROL_AGENT.value:
                    query = self._biocontrol_q(value)
                case Column.ACTIVITY_ID.value:
                    query = Q(short_id__contains=value.upper())
                case Column.ACTIVITY_TYPE.value:
                    needle = value.lower()
                    matches = [
                        t.value for t in ActivityType if needle in t.value.lower()
                    ]
                    query = Q(type__in=matches)
                case Column.ACTIVITY_DATE.value:
                    query = Q(date__contains=value)
                case Column.OWNERSHIP.value:
                    query = Q(computed_ownership__icontains=value)
                case Column.MOTI.value:
                    query = Q(computed_moti_districts__icontains=value)
                case Column.IPMA.value:
                    query = Q(computed_invasive_plant_management_areas__icontains=value)
                case Column.REGIONAL_DISTRICTS.value:
                    query = Q(computed_regional_districts__icontains=value)
                case Column.BIOGEOCLIMATIC_ZONES.value:
                    query = Q(computed_biogeoclimatic_zone__icontains=value)
                case Column.ELEVATION.value:
                    query = Q(computed_elevation_m__contains=value)
                case Column.CREATED_BY.value:
                    query = Q(creating_user__username__icontains=value)
                case Column.BATCH_ID.value:
                    query = Q(batch_id__contains=value)
                case Column.ACTIVITY_SUBTYPE.value:
                    needle = value.lower()
                    matches = [
                        name
                        for name, readable in _subtype_readable_map().items()
                        if needle in readable.lower() or needle in name.lower()
                    ]
                    query = Q(subtype__in=matches)
                case Column.PROJECT_CODE.value:
                    model = DraftProjectCode if self.filter_drafts else ProjectCode
                    has_matching_pc = Exists(
                        model.objects.filter(
                            activity_data_record__activity_id=OuterRef("pk"),
                            description__icontains=value,
                        )
                    )
                    query = Q(has_matching_pc)
                case Column.JURISDICTION.value:
                    model = DraftJurisdiction if self.filter_drafts else Jurisdiction
                    has_matching_jurisdiction = Exists(
                        model.objects.filter(
                            activity_data_record__activity_id=OuterRef("pk"),
                            jurisdiction__full__icontains=value,
                        )
                    )
                    query = Q(has_matching_jurisdiction)
                case Column.EMPLOYERS.value:
                    model = DraftEmployer if self.filter_drafts else Employer
                    has_matching_agency = Exists(
                        model.objects.filter(
                            activity_data_record__activity_id=OuterRef("pk"),
                            employer__full__icontains=value,
                        )
                    )
                    query = Q(has_matching_agency)
                case Column.AGENCIES.value:
                    model = DraftFundingAgency if self.filter_drafts else FundingAgency
                    has_matching_agency = Exists(
                        model.objects.filter(
                            activity_data_record__activity_id=OuterRef("pk"),
                            agency__full__icontains=value,
                        )
                    )
                    query = Q(has_matching_agency)
                case Column.UPDATED_BY.value:
                    if self.filter_drafts:
                        query = Q(creating_user__username__icontains=value)
                    else:
                        """Match latest mod record's user, or creating_user if no mod record exists."""
                        latest_mod_qs = ActivityModificationRecord.objects.filter(
                            activity_id=OuterRef("pk")
                        ).order_by("-version", "-pk")

                        self.queryset = self.queryset.annotate(
                            _latest_mod_version=Subquery(
                                latest_mod_qs.values("version")[:1]
                            ),
                            _latest_mod_matches_user=Exists(
                                ActivityModificationRecord.objects.filter(
                                    activity_id=OuterRef("pk"),
                                    version=OuterRef("_latest_mod_version"),
                                    user__username__icontains=value,
                                )
                            ),
                        )
                        has_mod_record_and_matches = Q(
                            _latest_mod_version__isnull=False,
                            _latest_mod_matches_user=True,
                        )
                        no_mod_record_and_creator_matches = Q(
                            _latest_mod_version__isnull=True,
                            creating_user__username__icontains=value,
                        )
                        query = (
                            has_mod_record_and_matches
                            | no_mod_record_and_creator_matches
                        )
                case Column.RISO.value:
                    model = DraftRisoArea if self.filter_drafts else RisoArea
                    matching_orgs = list(
                        model.objects.filter(organization__icontains=value)
                        .values_list("organization", flat=True)
                        .distinct()
                    )
                    if not matching_orgs:
                        query = Q(pk__in=[])
                    else:
                        query = Q(
                            Exists(
                                model.objects.filter(
                                    activity_data_record__activity_id=OuterRef("pk"),
                                    organization__in=matching_orgs,
                                )
                            )
                        )

        if is_negation:
            return ~query
        return query

    def _build_simple_subq(
        self, model, key: str, asc: bool = True, code_table_ref: bool = True
    ):
        """Create a simple SubQuery for Sort ordering (case-insensitive)"""
        field_path = f"{key}__full" if code_table_ref else key
        main_order = (
            Lower(field_path).asc(nulls_last=True)
            if asc
            else Lower(field_path).desc(nulls_last=True)
        )

        return (
            model.objects.filter(activity_data_record__activity_id=OuterRef("pk"))
            .order_by(main_order)
            .values(field_path)[:1]
        )

    def guarded_annotation(
        self, annotation: str, query: QuerySet, output_field=CharField
    ):
        """Prevent annotations from overwriting existing ones."""
        if annotation not in self.queryset.query.annotations:
            field_instance = (
                output_field() if isinstance(output_field, type) else output_field
            )
            expr = (
                Subquery(query, output_field=field_instance)
                if field_instance is not None
                else Subquery(query)
            )
            self.queryset = self.queryset.annotate(**{annotation: expr})

    ## For Querying Multiple Biocontrol Fields at once
    def _biocontrol_pk_subq(self, path: str, value: List[str]):
        return self.model.objects.filter(**{f"{path}__in": value}).values("pk")

    def _biocontrol_q(self, value: str) -> Q:
        codes = BiocontrolAgentCode.objects.filter(full__icontains=value).values("pk")
        q = Q()
        for path in self.BIOCONTROL_PATHS:
            q |= Q(pk__in=self._biocontrol_pk_subq(path, codes))
        return q

    ## For Querying Multiple Plant Fields at once
    def _plant_pk_subq(self, path: str, value: List[str], obs_type: str | None = None):
        """
        Activity pks that have a matching plant via ONE entry path.
        `path` looks like '<...>aquaticplantobservationentry__invasive_plant'.
        """
        filters = {f"{path}__in": value}
        if obs_type:
            entry_path = path.rsplit("__", 1)[0]  # drop the trailing '__invasive_plant'
            filters[f"{entry_path}__observation_type"] = obs_type
            filters["type"] = ActivityType.Observation.value
        # Everything is in one filter() call so Django reuses the same joined row
        # for the plant and the observation_type check.
        return self.model.objects.filter(**filters).values("pk")

    def _build_plant_q(self, paths, value, obs_type: str | None = None) -> Q:
        plant_codes = PlantCode.objects.filter(full__icontains=value).values("pk")
        q = Q()
        for path in paths:
            q |= Q(pk__in=self._plant_pk_subq(path, plant_codes, obs_type))
        return q

    # Bridge functions to avoid needing to branch into queryset for endpoint specific functionality (Tiles)
    def exists(self):
        return self.queryset.exists()

    def aexists(self):
        return self.queryset.aexists()

    def filter(self, *args, **kwargs):
        self.queryset = self.queryset.filter(*args, **kwargs)
        return self

    def annotate(self, *args, **kwargs):
        self.queryset = self.queryset.annotate(*args, **kwargs)
        return self

    def aggregate(self, *args, **kwargs):
        return self.queryset.aggregate(*args, **kwargs)

    def aaggregate(self, *args, **kwargs):
        return self.queryset.aaggregate(*args, **kwargs)

    def get(self, *args, **kwargs):
        return self.queryset.get(*args, **kwargs)

    def values(self, *args, **kwargs):
        self.queryset = self.queryset.values(*args, **kwargs)
        return self

    @property
    def query(self):
        return self.queryset
