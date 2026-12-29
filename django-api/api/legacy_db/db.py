from dataclasses import dataclass
import logging
from typing import Literal

from api.legacy_db.iapp_query import fetch_iapp_site_rows
from api.legacy_db.iapp_serializer import LegacyIAPPSite
from api.legacy_db.migrate import MigrationCumulativeTaskResult, MigrationTaskResult
from api.legacy_db.migrate_iapp import create_iapp_site, refresh_iapp_site
from api.legacy_db.model_serializer import LegacyActivity, LegacyUserWithRoles
from api.models import EmployerAssociation, PACNumber, Role, User
from api.models.activity import (
    Activity,
    ActivityDataRecord,
    BiocontrolHostAssociation,
    RestrictedBiocontrol,
    UploadedImage,
)
from api.models.auth import AgencyAssociation, HistoricalUserName, PACServiceNumber
from api.models.codes import (
    AdjacentLandUseCode,
    AgentLocationFoundCode,
    AgentLocationFoundTerrainCode,
    AquaticPlantCode,
    AspectCode,
    BaseCode,
    BioAgentCollectionMethodCode,
    BioAgentLifeStageCode,
    BioAgentMonitoringMethodCode,
    BiocontrolAgentCode,
    BiocontrolPresenceCode,
    ChemicalApplicationMethodDirectCode,
    ChemicalApplicationMethodSprayCode,
    ChemicalPrecautionaryStatement,
    CloudCoverCode,
    DensityCode,
    DisposalMethodCode,
    DistributionCode,
    EfficacyManagementRatingCode,
    EmployerCode,
    FundingAgencyCode,
    GranularHerbicideCode,
    HerbicideApplicationMethodCode,
    HerbicideCode,
    HerbicideTypeCode,
    InvasivePlantsOnSiteCode,
    JurisdictionCode,
    LiquidHerbicideCode,
    MesoslopePositionCode,
    PestManagementPlan,
    PlantCode,
    PlantLifeStageCode,
    PlantMechanicalTreatmentMethodCode,
    PlantPositionCode,
    PlantsWithBiocontrol,
    PrecipitationCode,
    ServiceLicenseNumberAndCompany,
    ShorelineTypeCode,
    SiteSurfaceShapeCode,
    SlopePercentCode,
    SoilTextureCode,
    SpecificUseCode,
    SubstrateCode,
    TerrestrialPlantCode,
    TreatmentEfficacyRatingCode,
    WaterLevelManagement,
    WaterbodyFlowCode,
    WaterbodyFlowSeasonalCode,
    WaterbodySubstrateCode,
    WaterbodyTypeCode,
    WaterbodyUseCode,
    WindDirectionCode,
)
from api.models.etl import ActivityPendingLink, ETLRecord
from api.models.iapp import IAPPSite
from api.utils.timezones import legacy_local_to_aware
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import DatabaseError
from django.db.models import Q
from django.utils import timezone
from invasivesbc.settings import LEGACY_DB_CONNECTION_STRING
import psycopg
from psycopg.rows import dict_row
from pydantic import ValidationError
from rich import pretty

logging.basicConfig(level=logging.DEBUG)
logging.getLogger("psycopg").setLevel(logging.DEBUG)

log = logging.getLogger("legacy-import")

ETL_PROGRESS_INTERVAL = 1000  # update the db record every N rows


def _update_etl_progress(
    etl_record: ETLRecord | None, result: MigrationCumulativeTaskResult
) -> None:
    # `updated` is auto_now, so saving also refreshes it for anyone watching for stalls
    if etl_record is None:
        return
    etl_record.processed = result.total
    etl_record.stats = vars(result)
    etl_record.save(update_fields=["processed", "stats", "updated"])


@dataclass
class ActivityMigrationStatistics:
    source: str
    attempted: int = 0
    succeeded: int = 0
    failed_for_any_reason: int = 0
    failed_parse: int = 0
    failed_translate: int = 0
    failed_validate: int = 0
    pending_links_created: int = 0
    pre_existing: int = 0
    clobbered: int = 0


@dataclass
class CodeMigrationStatistics:
    attempted: int = 0
    succeeded: int = 0
    failed_for_any_reason: int = 0
    not_modified: int = 0
    no_equivalent_code: int = 0


@dataclass
class ActivityLinkStatistics:
    attempted: int = 0
    succeeded: int = 0
    failed_for_any_reason: int = 0


@dataclass
class UserMigrationStatistics:
    attempted: int = 0
    succeeded: int = 0
    failed_for_any_reason: int = 0


class LegacyDB:
    def __init__(self):
        pass

    @staticmethod
    def _code_class_for_code(code: str):
        match code:

            case "adjacent_land_use_code":
                return AdjacentLandUseCode

            case "agent_location_code":
                return AgentLocationFoundCode

            case "aspect_code":
                return AspectCode

            case "bioagent_maturity_status_code":
                pass

            case "biocontrol_collection_code":
                return BioAgentCollectionMethodCode

            case "biocontrol_monitoring_methods_code":
                return BioAgentMonitoringMethodCode

            case "biological_agent_code":
                return BiocontrolAgentCode

            case "biological_agent_presence_code":
                return BiocontrolPresenceCode

            case "biological_agent_stage_code":
                return BioAgentLifeStageCode

            case "chemical_method_direct":
                return ChemicalApplicationMethodDirectCode

            case "chemical_method_spray":
                return ChemicalApplicationMethodSprayCode

            case "cloud_cover_code":
                return CloudCoverCode

            case "collecting_plant_count_code":
                pass

            case "efficacy_code":
                return TreatmentEfficacyRatingCode

            case "employer_code":
                return EmployerCode

            case "granular_herbicide_code":
                return GranularHerbicideCode

            case "inflow_permanent_code":
                return WaterbodyFlowCode

            case "inflow_temporary_code":
                return WaterbodyFlowSeasonalCode

            case "invasive_code":
                pass

            case "invasive_plant_aquatic_code":
                return AquaticPlantCode

            case "invasive_plant_change_code":
                pass

            case "invasive_plant_code":
                return TerrestrialPlantCode

            case "invasive_plant_code_withbiocontrol":
                return PlantsWithBiocontrol

            case "invasive_plant_density_code":
                return DensityCode

            case "invasive_plant_distribution_code":
                return DistributionCode

            case "invasive_species_agency_code":
                return FundingAgencyCode

            case "jurisdiction_code":
                return JurisdictionCode

            case "liquid_herbicide_code":
                return LiquidHerbicideCode

            case "location_agents_found_code":
                return AgentLocationFoundTerrainCode

            case "management_efficacy_code":
                return EfficacyManagementRatingCode

            case "mechanical_disposal_code":
                return DisposalMethodCode

            case "mechanical_method_code":
                return PlantMechanicalTreatmentMethodCode

            case "mesoslope_position_code":
                return MesoslopePositionCode

            case "monitoring_evidence_code":
                return InvasivePlantsOnSiteCode

            case "outflow_code":
                return WaterbodyFlowCode

            case "pest_management_plan":
                return PestManagementPlan

            case "plant_life_stage_code":
                return PlantLifeStageCode

            case "plant_position_code":
                return PlantPositionCode

            case "precautionary_statement_code":
                return ChemicalPrecautionaryStatement

            case "precipitation_code":
                return PrecipitationCode

            case "shoreline_type_code":
                return ShorelineTypeCode

            case "service_license_code":
                return ServiceLicenseNumberAndCompany

            case "site_surface_shape_code":
                return SiteSurfaceShapeCode

            case "slope_code":
                return SlopePercentCode

            case "soil_texture_code":
                return SoilTextureCode

            case "specific_use_code":
                return SpecificUseCode

            case "surface_substrate_code":
                return SubstrateCode

            case "waterbody_use_code":
                return WaterbodyUseCode

            case "granular_herbicide_code":
                return GranularHerbicideCode

            case "liquid_herbicide_code":
                return LiquidHerbicideCode

            case "herbicide_type_code":
                return HerbicideTypeCode

            case "chemical_method_code":
                return HerbicideApplicationMethodCode

            case _:
                return None

    @staticmethod
    def add_hardcoded_codes():
        ap = AquaticPlantCode.objects.all()
        tp = TerrestrialPlantCode.objects.all()

        PlantCode.objects.bulk_create(
            [PlantCode(code=p.code, full=p.full) for p in ap], ignore_conflicts=True
        )
        PlantCode.objects.bulk_create(
            [PlantCode(code=p.code, full=p.full) for p in tp], ignore_conflicts=True
        )

        lherb = LiquidHerbicideCode.objects.all()
        gherb = GranularHerbicideCode.objects.all()
        HerbicideCode.objects.bulk_create(
            [HerbicideCode(code=h.code, full=h.full) for h in lherb],
            ignore_conflicts=True,
        )
        HerbicideCode.objects.bulk_create(
            [HerbicideCode(code=h.code, full=h.full) for h in gherb],
            ignore_conflicts=True,
        )
        WindDirectionCode.objects.update_or_create(
            code="No Wind", full="No Wind", code_sort_order=10
        )
        WindDirectionCode.objects.update_or_create(
            code="N", full="North", code_sort_order=20
        )
        WindDirectionCode.objects.update_or_create(
            code="NE", full="Northeast", code_sort_order=30
        )
        WindDirectionCode.objects.update_or_create(
            code="E", full="East", code_sort_order=40
        )
        WindDirectionCode.objects.update_or_create(
            code="SE", full="Southeast", code_sort_order=50
        )
        WindDirectionCode.objects.update_or_create(
            code="S", full="South", code_sort_order=60
        )
        WindDirectionCode.objects.update_or_create(
            code="SW", full="Southwest", code_sort_order=70
        )
        WindDirectionCode.objects.update_or_create(
            code="W", full="West", code_sort_order=80
        )
        WindDirectionCode.objects.update_or_create(
            code="NW", full="Northwest", code_sort_order=90
        )

        WaterLevelManagement.objects.update_or_create(
            code="None", full="None", code_sort_order=10
        )
        WaterLevelManagement.objects.update_or_create(
            code="Dam", full="Dam", code_sort_order=20
        )
        WaterLevelManagement.objects.update_or_create(
            code="Other", full="Other", code_sort_order=30
        )
        WaterLevelManagement.objects.update_or_create(
            code="Station", full="Station", code_sort_order=40
        )
        WaterLevelManagement.objects.update_or_create(
            code="Weir", full="Weir", code_sort_order=50
        )

        WaterbodyTypeCode.objects.update_or_create(
            code="Bog", full="Bog", code_sort_order=10
        )

        WaterbodyTypeCode.objects.update_or_create(
            code="Confined Pond", full="Confined Pond", code_sort_order=20
        )
        WaterbodyTypeCode.objects.update_or_create(
            code="Discharging Pond", full="Discharging Pond", code_sort_order=30
        )
        WaterbodyTypeCode.objects.update_or_create(
            code="Ditch", full="Ditch", code_sort_order=40
        )
        WaterbodyTypeCode.objects.update_or_create(
            code="Intertidal", full="Intertidal", code_sort_order=50
        )
        WaterbodyTypeCode.objects.update_or_create(
            code="Lake", full="Lake", code_sort_order=60
        )
        WaterbodyTypeCode.objects.update_or_create(
            code="River", full="River", code_sort_order=70
        )
        WaterbodyTypeCode.objects.update_or_create(
            code="Slough", full="Slough", code_sort_order=80
        )
        WaterbodyTypeCode.objects.update_or_create(
            code="Stream", full="Stream", code_sort_order=90
        )
        WaterbodyTypeCode.objects.update_or_create(
            code="Wetland", full="Wetland", code_sort_order=100
        )

        WaterbodySubstrateCode.objects.update_or_create(
            code="Clay", defaults={"full": "Clay", "code_sort_order": 10}
        )
        WaterbodySubstrateCode.objects.update_or_create(
            code="Cobble", defaults={"full": "Cobble", "code_sort_order": 20}
        )
        WaterbodySubstrateCode.objects.update_or_create(
            code="Concrete", defaults={"full": "Concrete", "code_sort_order": 30}
        )
        WaterbodySubstrateCode.objects.update_or_create(
            code="Gravel", defaults={"full": "Gravel", "code_sort_order": 40}
        )
        WaterbodySubstrateCode.objects.update_or_create(
            code="Rip-rap", defaults={"full": "Rip-rap", "code_sort_order": 50}
        )
        WaterbodySubstrateCode.objects.update_or_create(
            code="Sand", defaults={"full": "Sand", "code_sort_order": 60}
        )
        WaterbodySubstrateCode.objects.update_or_create(
            code="Silt/Organic",
            defaults={"full": "Silt/Organic", "code_sort_order": 70},
        )

    @staticmethod
    def migrate_biocontrol_maps():
        # language=PostgreSQL
        restricted_agent_query = """
        SELECT agent_code_name
        FROM invasivesbc.private_biocontrol_agents
        """
        # language=PostgreSQL
        agent_host_association_query = """
        SELECT plant_code_name, agent_code_name
        FROM invasivesbc.plant_agent_treatment
        """

        with psycopg.connect(LEGACY_DB_CONNECTION_STRING, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                result = cursor.execute(restricted_agent_query)
                for row in result.fetchall():
                    RestrictedBiocontrol.objects.get_or_create(
                        agent=BiocontrolAgentCode(code=row["agent_code_name"])
                    )

                result = cursor.execute(agent_host_association_query)
                for row in result.fetchall():
                    BiocontrolHostAssociation.objects.get_or_create(
                        agent=BiocontrolAgentCode(code=row["agent_code_name"]),
                        plant=PlantsWithBiocontrol(code=row["plant_code_name"]),
                    )

    @staticmethod
    def migrate_codes(dry_run=False):
        # language=PostgreSQL
        query = """select c.code_name                  as code_name,
                      c.code_description           as code_description,
                      c.code_sort_order            as sort_order,
                      ch.code_header_name          as header_name,
                      cc.code_category_name        as category,
                      cc.code_category_description as category_description,
                      cc.code_category_title       as category_title
               from invasivesbc.code c
                      join code_header ch on c.code_header_id = ch.code_header_id
                      join code_category cc on cc.code_category_id = ch.code_category_id
               order by code_category_title, code_header_name;"""

        stats = CodeMigrationStatistics()

        if not dry_run:
            LegacyDB.add_hardcoded_codes()

        with psycopg.connect(LEGACY_DB_CONNECTION_STRING, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                previously_warned_about = []

                result = cursor.execute(query)
                for row in result.fetchall():
                    stats.attempted += 1
                    code_class: BaseCode | None = LegacyDB._code_class_for_code(
                        row["header_name"]
                    )
                    if code_class is not None:
                        found = code_class.objects.filter(code=row["code_name"]).first()
                        if found is not None:
                            log.debug(
                                f"{row['header_name']}:{row['code_name']} is already migrated"
                            )
                            stats.not_modified += 1
                        else:
                            try:
                                create = code_class()
                                create.code = row["code_name"]
                                create.full = row["code_description"]
                                create.code_sort_order = row["sort_order"]
                                create.save()
                                stats.succeeded += 1
                            except Exception as e:
                                log.error(
                                    f"{row['header_name']}:{row['code_name']} could not be migrated",
                                    exc_info=True,
                                )
                                stats.failed_for_any_reason += 1
                    else:
                        stats.no_equivalent_code += 1
                        if row["header_name"] not in previously_warned_about:
                            previously_warned_about.append(row["header_name"])
                            log.warning(
                                f"{row['header_name']} has no equivalent code table"
                            )
        if not dry_run:
            LegacyDB.migrate_biocontrol_maps()

        return stats

    @staticmethod
    def restore_media_links(
        etl_record: ETLRecord | None = None,
    ) -> None:

        sourcing_query = """
                         select activity_id,
                                activity_type,
                                activity_subtype,
                                activity_payload,
                                form_status,
                                batch_id,
                                row_number,

                                subject,

                                created_timestamp,
                                received_timestamp,
                                deleted_timestamp,

                                created_by,
                                created_by_with_guid,

                                updated_by,
                                updated_by_with_guid

                         from invasivesbc.activity_incoming_data
                         where iscurrent = true
                           and form_status like 'Submitted'
                           and jsonb_typeof(activity_payload->'media') = 'array'
                           and jsonb_array_length(activity_payload->'media') > 0
                           order by created_timestamp asc
                         """

        with psycopg.connect(LEGACY_DB_CONNECTION_STRING, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                result = cursor.execute(sourcing_query)
                rows = result.fetchall()
                if etl_record is not None:
                    etl_record.total = len(rows)
                    etl_record.save(update_fields=["total", "updated"])

                for row in rows:
                    activity_id = row["activity_id"]

                    # load it
                    parsed_activity = LegacyActivity.model_validate(row, extra="forbid")

                    found = None
                    try:
                        found = Activity.objects.filter(id=activity_id).first()
                    except ValidationError as e:
                        logging.warning(f"activity id invalid, {activity_id}")

                    if found is None:
                        logging.info(
                            f"activity {activity_id} does not exist in nmdb, skipping"
                        )
                        continue
                    else:
                        logging.info(f"matched with {found}")

                        for img in parsed_activity.activity_payload.media_keys:
                            if UploadedImage.objects.filter(
                                activity_data_record__activity_id=activity_id,
                                file_name=img,
                            ).exists():
                                logging.info(
                                    f"image {img} already exists on {activity_id}, skipping"
                                )
                            else:
                                adr = ActivityDataRecord.objects.create(activity=found)
                                best_name = "Migrated Image"
                                if parsed_activity.activity_payload.media is not None:
                                    best_name = next(
                                        (
                                            m.description
                                            for m in parsed_activity.activity_payload.media
                                            if m.media_key == img
                                        ),
                                        best_name,
                                    )
                                UploadedImage.objects.create(
                                    activity_data_record=adr,
                                    file_name=img,
                                    description=best_name,
                                    pre_existing=True,
                                )
                                logging.warning(parsed_activity.activity_payload.media)
                                logging.info(
                                    f"created image record {best_name} for {found} [{img}]"
                                )

        logging.info("run complete")

    @staticmethod
    def migrate_activities(
        dry_run=False,
        clobber=False,
        source: Literal["all", "previously-failed", "random-sample", "single"] = "all",
        restrict_to_subtype: str | None = None,
        pk=None,
        skip_autofill=False,
        etl_record: ETLRecord | None = None,
    ) -> MigrationCumulativeTaskResult:

        from api.tasks import import_single_activity

        sourcing_query = ""
        sourcing_query_parameters = {}

        match source:
            case "all":
                sourcing_query = "select activity_id from invasivesbc.activity_incoming_data where iscurrent=true and form_status like 'Submitted' and deleted_timestamp is NULL"
            case "random-sample":
                sourcing_query = "select activity_id from invasivesbc.activity_incoming_data where iscurrent=true and form_status like 'Submitted' and deleted_timestamp is NULL and random() >= 0.98"
            case "single":
                sourcing_query = "select activity_id from invasivesbc.activity_incoming_data where iscurrent=true and form_status like 'Submitted' and deleted_timestamp is NULL and activity_id = %(pk)s"
                sourcing_query_parameters["pk"] = pk

        if restrict_to_subtype is not None:
            sourcing_query = (
                f"{sourcing_query} and activity_subtype = %(activity_subtype)s"
            )
            sourcing_query_parameters["activity_subtype"] = restrict_to_subtype

        cumulative_result = MigrationCumulativeTaskResult()

        with psycopg.connect(LEGACY_DB_CONNECTION_STRING, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                result = cursor.execute(sourcing_query, sourcing_query_parameters)
                rows = result.fetchall()
                if etl_record is not None:
                    etl_record.total = len(rows)
                    etl_record.save(update_fields=["total", "updated"])
                for row in rows:
                    activity_id = row["activity_id"]
                    task = import_single_activity.apply(
                        args=(activity_id,),
                        kwargs={
                            "dry_run": dry_run,
                            "clobber": clobber,
                            "skip_autofill": skip_autofill,
                        },
                    )  # not an async call
                    result = task.get()
                    cumulative_result.add(result)
                    if cumulative_result.total % ETL_PROGRESS_INTERVAL == 0:
                        _update_etl_progress(etl_record, cumulative_result)

        logging.info("run complete")
        logging.info(cumulative_result)
        return cumulative_result

    @staticmethod
    def migrate_iapp(
        dry_run=False,
        clobber=False,
        source: Literal["all", "random-sample"] = "all",
        etl_record: ETLRecord | None = None,
    ) -> MigrationCumulativeTaskResult:
        if source not in ("all", "random-sample"):
            raise ValueError(f"Unsupported IAPP source: {source}")

        cumulative_result = MigrationCumulativeTaskResult()
        with psycopg.connect(LEGACY_DB_CONNECTION_STRING, row_factory=dict_row) as conn:
            site_ids = None
            if source == "random-sample":
                with conn.cursor() as cursor:
                    result = cursor.execute(
                        "SELECT sampled.site_id "
                        "FROM ( "
                        "SELECT DISTINCT site_id "
                        "FROM invasivesbc.site_selection_extract "
                        ") AS sampled "
                        "WHERE random() < 0.02"
                    )
                    site_ids = [row["site_id"] for row in result.fetchall()]

            if etl_record is not None:
                with conn.cursor() as cursor:
                    cursor.execute(
                        "SELECT count(DISTINCT site_id) AS n "
                        "FROM invasivesbc.site_selection_extract "
                        "WHERE %(site_ids)s::int[] IS NULL "
                        "OR site_id = ANY(%(site_ids)s::int[])",
                        {"site_ids": site_ids},
                    )
                    etl_record.total = cursor.fetchone()["n"]
                etl_record.save(update_fields=["total", "updated"])

            for row in fetch_iapp_site_rows(conn, site_ids):
                site_id = row["site_id"]
                status = MigrationTaskResult(record_id=str(site_id))
                try:
                    site = LegacyIAPPSite.model_validate(row)
                    status.parse_ok = True
                    if dry_run:
                        pretty.pprint(site)
                    else:
                        status.pre_existing = IAPPSite.objects.filter(
                            pk=site.site_id
                        ).exists()
                        if status.pre_existing and clobber:
                            refresh_iapp_site(site)
                            status.clobbered = True
                            status.save_ok = True
                        elif not status.pre_existing:
                            create_iapp_site(site)
                            status.save_ok = True
                except ValidationError as error:
                    logging.warning("IAPP site %s failed to parse: %s", site_id, error)
                except DjangoValidationError as error:
                    logging.warning(
                        "IAPP site %s failed validation: %s", site_id, error
                    )
                    status.django_validation_failed = True
                except DatabaseError:
                    logging.warning(
                        "database error while saving IAPP site %s",
                        site_id,
                        exc_info=True,
                    )
                except Exception:
                    logging.warning(
                        "IAPP site %s failed to migrate", site_id, exc_info=True
                    )
                    status.unspecified_failure = True
                status.save_skipped = dry_run or (status.pre_existing and not clobber)
                cumulative_result.add(status)
                if cumulative_result.total % ETL_PROGRESS_INTERVAL == 0:
                    _update_etl_progress(etl_record, cumulative_result)

        logging.info("IAPP migration complete")
        logging.info(cumulative_result)
        return cumulative_result

    @staticmethod
    def add_hardcoded_roles():
        Role.objects.update_or_create(
            name="administrator_plants".upper(),
            defaults={"description": "Administrator - Plants Only"},
        )
        Role.objects.update_or_create(
            name="administrator_animals".upper(),
            defaults={"description": "Administrator - Animals Only"},
        )
        Role.objects.update_or_create(
            name="bcgov_staff_animals".upper(),
            defaults={"description": "BC Government Staff User - Animals"},
        )
        Role.objects.update_or_create(
            name="bcgov_staff_plants".upper(),
            defaults={"description": "BC Government Staff User - Plants"},
        )
        Role.objects.update_or_create(
            name="bcgov_staff_both".upper(),
            defaults={"description": "BC Government Staff User - Both"},
        )
        Role.objects.update_or_create(
            name="contractor_manager_animals".upper(),
            defaults={"description": "Contractor Manager - Animals"},
        )
        Role.objects.update_or_create(
            name="contractor_manager_plants".upper(),
            defaults={"description": "Contractor Manager - Plants"},
        )
        Role.objects.update_or_create(
            name="contractor_manager_both".upper(),
            defaults={"description": "Contractor Manager - Both"},
        )
        Role.objects.update_or_create(
            name="contractor_staff_animals".upper(),
            defaults={"description": "Contractor Staff - Animals"},
        )
        Role.objects.update_or_create(
            name="contractor_staff_plants".upper(),
            defaults={"description": "Contractor Staff - Plants"},
        )
        Role.objects.update_or_create(
            name="contractor_staff_both".upper(),
            defaults={"description": "Contractor Staff - Both"},
        )
        Role.objects.update_or_create(
            name="indigenous_riso_manager_animals".upper(),
            defaults={"description": "Non-Provincial Government Manager - Animals"},
        )
        Role.objects.update_or_create(
            name="indigenous_riso_manager_plants".upper(),
            defaults={"description": "Non-Provincial Government Manager - Plants"},
        )
        Role.objects.update_or_create(
            name="indigenous_riso_manager_both".upper(),
            defaults={"description": "Non-Provincial Government Manager - Both"},
        )
        Role.objects.update_or_create(
            name="indigenous_riso_staff_animals".upper(),
            defaults={"description": "Non-Provincial Government Staff - Animals"},
        )
        Role.objects.update_or_create(
            name="indigenous_riso_staff_plants".upper(),
            defaults={"description": "Non-Provincial Government Staff - Plants"},
        )
        Role.objects.update_or_create(
            name="indigenous_riso_staff_both".upper(),
            defaults={"description": "Non-Provincial Government Staff - Both"},
        )
        Role.objects.update_or_create(
            name="master_administrator".upper(),
            defaults={"description": "Master Administrator"},
        )
        Role.objects.update_or_create(
            name="mussel_inspection_officer".upper(),
            defaults={"description": "Mussels Inspection Officer"},
        )
        Role.objects.update_or_create(
            name="biocontrol_user".upper(),
            defaults={"description": "Primary Biocontrol User"},
        )
        Role.objects.update_or_create(
            name="data_manager_animals".upper(),
            defaults={"description": "Data Manager - Animals"},
        )
        Role.objects.update_or_create(
            name="data_manager_plants".upper(),
            defaults={"description": "Data Manager - Plants"},
        )
        Role.objects.update_or_create(
            name="data_manager_both".upper(),
            defaults={"description": "Data Manager - Both"},
        )

    def migrate_users(dry_run=False):
        stats = UserMigrationStatistics()

        sourcing_query = """
                       select u.*,
                              string_agg(r.role_name::text, ', ' order by r.role_name) as roles
                       from invasivesbc.application_user u
                              left outer join user_access a on a.user_id = u.user_id
                              left outer join user_role r on r.role_id = a.role_id
                       group by u.user_id
                       """

        if not dry_run:
            LegacyDB.add_hardcoded_roles()

        with psycopg.connect(LEGACY_DB_CONNECTION_STRING, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                result = cursor.execute(sourcing_query)
                for row in result.fetchall():
                    stats.attempted += 1
                    try:
                        parsed = LegacyUserWithRoles.model_validate(row)
                        logging.debug(parsed)

                        if not dry_run:

                            # delete incorrectly-migrated users
                            if parsed.subject != parsed.subject_for_update:
                                updated_activities = Activity.objects.filter(
                                    creating_user__subject=parsed.subject_for_update
                                )
                                if updated_activities.exists():
                                    logging.warning(
                                        f"Activities for {parsed.subject} must be re-associated (run bind_activity_to_user)"
                                    )
                                updated_activities.update(creating_user=None)
                                HistoricalUserName.objects.filter(
                                    user_id=parsed.subject_for_update
                                ).delete()
                                User.objects.filter(
                                    subject=parsed.subject_for_update
                                ).delete()

                            def fetch_username():
                                """Parse Legacy user for current username"""
                                if parsed.preferred_username:
                                    return parsed.preferred_username
                                elif parsed.idir_account_name:
                                    return parsed.idir_account_name
                                elif parsed.bceid_account_name:
                                    return parsed.bceid_account_name
                                else:
                                    return None

                            User.objects.update_or_create(
                                subject=parsed.subject,
                                defaults={
                                    "email": parsed.email,
                                    "phone_number": parsed.work_phone_number,
                                    "created": (
                                        legacy_local_to_aware(parsed.created_at)
                                        if parsed.created_at
                                        else timezone.now()
                                    ),
                                    "display_name": parsed.display_name,
                                    "username": fetch_username(),
                                    "is_active": parsed.account_status == 1,
                                    "expiry_date": (
                                        parsed.expiry_date.date()
                                        if parsed.expiry_date
                                        else None
                                    ),
                                },
                            )

                            # bind historical usernames
                            HistoricalUserName.objects.filter(
                                user_id=parsed.subject
                            ).delete()

                            for hun in parsed.historical_user_names:
                                HistoricalUserName.objects.update_or_create(
                                    historical_username=hun,
                                    defaults={
                                        "user_id": parsed.subject,
                                    },
                                )

                            employers = []
                            if (
                                parsed.primary_employer is not None
                                and parsed.primary_employer != ""
                            ):
                                employers.append(parsed.primary_employer)
                            if parsed.employer is not None:
                                employers.extend(parsed.employer)

                            primary = True  # the first one, whether it's the old value for primary_employer or the first in the list, will be set as the 'primary'

                            # bind employers
                            for e in employers:
                                employer = EmployerCode.objects.filter(code=e).first()
                                if not employer:
                                    logging.warning(
                                        f"Employer {e} not found, creating placeholder"
                                    )
                                    employer = EmployerCode.objects.create(
                                        code=e, full=f"{e} -- ETL Placeholder"
                                    )

                                EmployerAssociation.objects.update_or_create(
                                    user_id=parsed.subject,
                                    employer=employer,
                                    is_primary=primary,
                                    defaults={"expires": None, "effective": None},
                                )
                                primary = False  # set subsequent entries as secondary

                            # bind funding agencies
                            agencies = []
                            if (
                                parsed.primary_agency is not None
                                and parsed.primary_agency != ""
                            ):
                                agencies.append(parsed.primary_agency)
                            if parsed.funding_agencies is not None:
                                agencies.extend(parsed.funding_agencies)

                            primary = True  # the first one, whether it's the old value for primary_agency or the first in the list, will be set as the 'primary'

                            for e in agencies:
                                funding_agency = FundingAgencyCode.objects.filter(
                                    code=e
                                ).first()
                                if not funding_agency:
                                    logging.warning(
                                        f"Funding Agency {e} not found, creating placeholder"
                                    )
                                    funding_agency = FundingAgencyCode.objects.create(
                                        code=e, full=f"{e} -- ETL Placeholder"
                                    )

                                AgencyAssociation.objects.update_or_create(
                                    user_id=parsed.subject,
                                    agency=funding_agency,
                                    is_primary=primary,
                                    defaults={"expires": None, "effective": None},
                                )
                                primary = False  # set subsequent entries as secondary

                            # pac numbers
                            if (
                                parsed.pac_number is not None
                                and parsed.pac_number != ""
                            ):
                                PACNumber.objects.update_or_create(
                                    user_id=parsed.subject,
                                    number=parsed.pac_number,
                                    defaults={"expires": None, "effective": None},
                                )
                            if (
                                parsed.pac_service_number_1 is not None
                                and parsed.pac_service_number_1.strip() != ""
                            ):
                                # a previous version of the migration incorrectly assumed pac_number == pac_service_number. delete the incorrect row.
                                delete_count, _ = PACNumber.objects.filter(
                                    user_id=parsed.subject,
                                    number=parsed.pac_service_number_1,
                                ).delete()
                                if delete_count > 0:
                                    logging.warning(
                                        f"Deleted incorrect PAC number {parsed.pac_service_number_1} for {parsed.subject}"
                                    )

                                PACServiceNumber.objects.update_or_create(
                                    user_id=parsed.subject,
                                    number=parsed.pac_service_number_1,
                                    defaults={"expires": None, "effective": None},
                                )
                            if (
                                parsed.pac_service_number_2 is not None
                                and parsed.pac_service_number_2.strip() != ""
                            ):
                                # a previous version of the migration incorrectly assumed pac_number == pac_service_number. delete the incorrect row.
                                delete_count, _ = PACNumber.objects.filter(
                                    user_id=parsed.subject,
                                    number=parsed.pac_service_number_2,
                                ).delete()
                                if delete_count > 0:
                                    logging.warning(
                                        f"Deleted incorrect PAC number {parsed.pac_service_number_2} for {parsed.subject}"
                                    )

                                    PACServiceNumber.objects.update_or_create(
                                        user_id=parsed.subject,
                                        number=parsed.pac_service_number_2,
                                        defaults={"expires": None, "effective": None},
                                    )

                            new_roles = set()
                            for r in parsed.roles if parsed.roles else []:
                                role = Role.objects.filter(name=r.upper()).first()
                                if not role:
                                    logging.warning(f"Role {r} not found")
                                else:
                                    new_roles.add(role)

                            user = User.objects.get(subject=parsed.subject)
                            prev_roles = user.roles.values_list("name", flat=True)
                            # As this may be run multiple times due to ETL, prevent constant rewriting of roles if there's no change
                            if prev_roles != new_roles:
                                user.roles.set(new_roles)

                        stats.succeeded += 1
                    except Exception as e:
                        logging.error(e)
                        stats.failed_for_any_reason += 1

        return stats

    @staticmethod
    def migrate_links(skip_autofill=False):
        stats = ActivityLinkStatistics()
        to_action = ActivityPendingLink.objects.filter(
            Q(actioned=False) | Q(success=False)
        )

        for link in to_action:
            logging.debug(
                f"{"re-trying" if link.actioned else "creating" } link {link.from_activity_id}<->{link.to_activity_id}"
            )
            stats.attempted += 1
            try:
                from_activity = Activity.objects.get(id=link.from_activity_id)
                to_activity = Activity.objects.get(id=link.to_activity_id)
                from_activity.linked_activities.add(to_activity)
                from_activity.save(skip_autofill=skip_autofill)
                link.success = True
                stats.succeeded += 1
            except Activity.DoesNotExist as e:
                logging.warning(
                    f"Either the `from` or `to` activity does not exist linking {link.from_activity_id}<->{link.to_activity_id}"
                )
                link.success = False
                stats.failed_for_any_reason += 1
            except DjangoValidationError as e:
                logging.warning(
                    f"Validation error for link {link.from_activity_id}<->{link.to_activity_id}"
                )
                link.success = False
                stats.failed_for_any_reason += 1
            finally:
                link.actioned = True
                link.save()

        return stats
