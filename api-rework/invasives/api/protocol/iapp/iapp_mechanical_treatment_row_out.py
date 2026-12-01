from ninja import Schema
from typing import Optional
from datetime import date


class IAPPMechanicalTreatmentRowOut(Schema):
    mechanicaltreatmentid: int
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
