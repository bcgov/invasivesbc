from ninja import Schema
from typing import Optional, Any
from datetime import date


class IAPPChemicalTreatmentRowOut(Schema):
    chemicaltreatmentid: Optional[int]
    treatment_date: Optional[date]
    treatment_paper_file_id: Optional[str]
    invasive_plant: Optional[str]
    pmp_number: Optional[str]
    service_licence_number: Optional[str]
    treatment_agency: Optional[str]
    employer: Optional[str]
    primary_applicator: Optional[str]
    other_applicators: Optional[str]
    method: Optional[str]
    herbicide: Optional[str]
    area_treated_hectares: Optional[float]
    application_rate_litres_per_hectare: Optional[float]
    amount_of_mix_used_litres: Optional[float]
    dilution_percent: Optional[float]
    delivery_rate_litres_per_hectare: Optional[float]
    amount_of_undiluted_herbicide_used_litres: Optional[float]
    tank_mix: Optional[str]
    wind_speed: Optional[int]
    wind_direction: Optional[int]
    temperature: Optional[int]
    humidity: Optional[int]
    treatment_comments: Optional[str]
    entered_by: Optional[str]
    date_entered: Optional[date]
    updated_by: Optional[str]
    date_updated: Optional[date]
