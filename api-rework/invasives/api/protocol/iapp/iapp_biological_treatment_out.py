from ninja import Schema
from typing import Optional
from datetime import date, time


class IAPPBiologicalTreatmentOut(Schema):
    biotreatmentid: Optional[int]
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
