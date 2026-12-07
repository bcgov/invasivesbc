from ninja import Schema, Field
from typing import List, Optional
from datetime import date


class IAPPMechanicalMonitoringRowOut(Schema):
    inspection_date: Optional[date]
    monitoring_paper_file_id: Optional[str]
    monitoring_agency: Optional[str]
    efficacy_rating: Optional[str]
    primary_surveyor: Optional[str]
    other_surveyors: Optional[str]
    monitoring_comments: Optional[str]
    entered_by: Optional[str]
    date_entered: Optional[date]
    updated_by: Optional[str]
    date_updated: Optional[date]


class IAPPMechanicalTreatmentRowOut(Schema):
    id: Optional[int] = Field(..., alias="mechanicaltreatmentid")
    treatment_date: Optional[date]
    site_paper_file_id: Optional[str]
    invasive_plant: Optional[str]
    treatment_agency: Optional[str]
    employer: Optional[str]
    primary_applicator: Optional[str]
    other_applicators: Optional[str]
    estimated_area_hectares: Optional[float]
    treatment_method: Optional[str]
    treatment_comments: Optional[str]
    entered_by: Optional[str]
    date_entered: Optional[date]
    updated_by: Optional[str]
    date_updated: Optional[date]
    monitoring: List[IAPPMechanicalMonitoringRowOut]

    @staticmethod
    def resolve_monitoring(obj) -> List[IAPPMechanicalMonitoringRowOut]:
        return obj.monitoring_records.all()
