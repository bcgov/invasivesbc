from ninja import Schema, Field
from typing import Optional
from datetime import date


class IAPPSurveyRowOut(Schema):
    id: int = Field(..., alias="surveyid")
    survey_date: date
    invasive_plant: str
    survey_paper_file_id: Optional[str]
    survey_type: Optional[str]
    primary_surveyor: Optional[str]
    other_surveyors: Optional[str]
    survey_agency: Optional[str]
    employer: Optional[str]
    estimated_area_hectares: Optional[float]
    density: Optional[str]
    distribution: Optional[str]
    survey_comments: Optional[str]
    entered_by: Optional[str]
    date_entered: Optional[date]
    updated_by: Optional[str]
    date_updated: Optional[date]
