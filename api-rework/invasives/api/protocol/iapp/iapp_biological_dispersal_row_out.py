from ninja import Schema, Field
from typing import Optional, Any
from datetime import date


def yn_bool(value: bool) -> bool:
    return "Yes" if bool(value) else "No"


class IAPPBiologicalDispersalRowOut(Schema):
    id: Optional[int] = Field(..., alias="biologicaldispersalid")
    inspection_date: Optional[date]
    dispersal_paper_file_id: Optional[str]
    dispersal_agency: Optional[str]
    primary_surveyor: Optional[str]
    other_surveyors: Optional[str]
    biological_agent: Optional[Any]
    agent_count: Optional[int]
    plant_count: Optional[int]
    count_duration: Optional[int]
    rootfeeding_damage: str
    foliar_feeding_damage: str
    seedfeeding_damage: str
    oviposition_marks: str
    eggs_present: str
    larvae_present: str
    pupae_present: str
    adults_present: str
    tunnels_present: str
    dispersal_utm_zone: Optional[int]
    dispersal_utm_easting: Optional[int]
    dispersal_utm_northing: Optional[int]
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
