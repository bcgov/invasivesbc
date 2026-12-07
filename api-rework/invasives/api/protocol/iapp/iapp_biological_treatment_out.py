from ninja import Schema, Field
from typing import List, Optional, Any
from datetime import date, time


def yn_bool(value: bool) -> bool:
    return "Yes" if bool(value) else "No"


class IAPPBiologicalTreatmentMonitoringRowOut(Schema):
    inspection_date: Optional[date]
    monitoring_paper_file_id: Optional[str]
    monitoring_agency: Optional[str]
    primary_surveyor: Optional[str]
    other_surveyors: Optional[str]
    biological_agent: Optional[str]
    agent_count: Optional[int]
    plant_count: Optional[int]
    count_duration: Optional[int]
    legacy_presence: Optional[str]
    foliar_feeding_damage: Optional[str]
    rootfeeding_damage: Optional[str]
    seedfeeding_damage: Optional[str]
    oviposition_marks: Optional[str]
    eggs_present: Optional[str]
    pupae_present: Optional[str]
    larvae_present: Optional[str]
    adults_present: Optional[str]
    tunnels_present: Optional[str]
    monitoring_comments: Optional[str]
    entered_by: Optional[str]
    date_entered: Optional[date]
    updated_by: Optional[str]
    date_updated: Optional[date]

    @staticmethod
    def resolve_rootfeeding_damage(obj) -> str:
        return yn_bool(obj.rootfeeding_damage)

    @staticmethod
    def resolve_foliar_feeding_damage(obj) -> str:
        return yn_bool(obj.foliar_feeding_damage)

    @staticmethod
    def resolve_seedfeeding_damage(obj) -> str:
        return yn_bool(obj.seedfeeding_damage)

    @staticmethod
    def resolve_oviposition_marks(obj) -> str:
        return yn_bool(obj.oviposition_marks)

    @staticmethod
    def resolve_eggs_present(obj) -> str:
        return yn_bool(obj.eggs_present)

    @staticmethod
    def resolve_larvae_present(obj) -> str:
        return yn_bool(obj.larvae_present)

    @staticmethod
    def resolve_pupae_present(obj) -> str:
        return yn_bool(obj.pupae_present)

    @staticmethod
    def resolve_adults_present(obj) -> str:
        return yn_bool(obj.adults_present)

    @staticmethod
    def resolve_tunnels_present(obj) -> str:
        return yn_bool(obj.tunnels_present)

    @staticmethod
    def resolve_legacy_presence(obj) -> str:
        return yn_bool(obj.legacy_presence)


class IAPPBiologicalTreatmentOut(Schema):
    id: Optional[int] = Field(..., alias="biotreatmentid")
    treatment_date: Optional[date]
    treatment_paper_file_id: Optional[str]
    invasive_plant: Optional[str]
    treatment_agency: Optional[str]
    employer: Optional[str]
    primary_applicator: Optional[str]
    other_applicators: Optional[str]
    biological_agent: Optional[str]
    agent_life_stage: Optional[str]
    release_time: Optional[time]
    bioagent_source: Optional[str]
    release_quantity: Optional[int]
    treatment_comments: Optional[str]
    release_utm_zone: Optional[int]
    release_utm_easting: Optional[int]
    release_utm_northing: Optional[int]
    entered_by: Optional[str]
    date_entered: Optional[date]
    updated_by: Optional[str]
    date_updated: Optional[date]
    monitoring: List[IAPPBiologicalTreatmentMonitoringRowOut]

    @staticmethod
    def resolve_monitoring(obj) -> List[IAPPBiologicalTreatmentMonitoringRowOut]:
        return obj.monitoring_records.all()
