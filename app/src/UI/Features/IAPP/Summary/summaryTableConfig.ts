import {
  IappBiologicalDispersalRowOut,
  IappBiologicalTreatmentOut,
  IappChemicalTreatmentRowOut,
  IappMechanicalTreatmentRowOut,
  IappSurveyRowOut
} from 'api/api-schema';

type SummaryType =
  | IappBiologicalDispersalRowOut
  | IappBiologicalTreatmentOut
  | IappChemicalTreatmentRowOut
  | IappMechanicalTreatmentRowOut
  | IappSurveyRowOut;

type SummaryTableProps = {
  rows: Array<SummaryType>;
  type: 'biological-dispersals' | 'biological-treatments' | 'chemical-treatments' | 'mechanical-treatments' | 'surveys';
};

type ConfigType = {
  cols: Array<{ key: string; label: string }>;
  has_monitoring: boolean;
  monitoring_cols?: Array<{ key: string; label: string }>;
  title: string;
};
const summaryTableConfig: Record<SummaryTableProps['type'], ConfigType> = {
  'biological-dispersals': {
    title: 'Biological Dispersal',
    has_monitoring: false,
    cols: [
      { key: 'id', label: 'Dispersal ID' },
      { key: 'inspection_date', label: 'Inspection Date' },
      { key: 'dispersal_paper_file_id', label: 'Monitoring Paper File ID' },
      { key: 'dispersal_agency', label: 'Dispersal Agency' },
      { key: 'primary_surveyor', label: 'Primary Surveyor' },
      { key: 'other_surveyors', label: 'Other Surveyors' },
      { key: 'biological_agent', label: 'Biological Agent' },
      { key: 'agent_count', label: 'Agent Count' },
      { key: 'plant_count', label: 'Plant Count' },
      { key: 'count_duration', label: 'Count Duration (min)' },
      { key: 'rootfeeding_damage', label: 'Legacy Presence' },
      { key: 'foliar_feeding_damage', label: 'Foliar Feeding Damage' },
      { key: 'seedfeeding_damage', label: 'Root Feeding Damage' },
      { key: 'oviposition_marks', label: 'Seed Feeding Damage' },
      { key: 'eggs_present', label: 'Oviposition Marks' },
      { key: 'larvae_present', label: 'Eggs Present' },
      { key: 'pupae_present', label: 'Pupae Present' },
      { key: 'adults_present', label: 'Adults Present' },
      { key: 'tunnels_present', label: 'Tunnels Present' },
      { key: 'dispersal_utm_zone', label: 'UTM Zone' },
      { key: 'dispersal_utm_easting', label: 'UTM Easting' },
      { key: 'dispersal_utm_northing', label: 'UTM Northing' },
      { key: 'monitoring_comments', label: 'Dispersal Comments' },
      { key: 'entered_by', label: 'Entered By' },
      { key: 'date_entered', label: 'Date Entered' },
      { key: 'updated_by', label: 'Updated By' },
      { key: 'date_updated', label: 'Date Updated' }
    ]
  },
  'biological-treatments': {
    title: 'Biological Treatments',
    has_monitoring: true,
    cols: [
      { key: 'id', label: 'Treatment ID' },
      { key: 'treatment_date', label: 'Treatment Date' },
      { key: 'treatment_paper_file_id', label: 'Paper File ID' },
      { key: 'invasive_plant', label: 'Common Name' },
      { key: 'invasive_species_agency_code', label: 'Treatment Agency' },
      { key: 'employer', label: 'Employer' },
      { key: 'primary_applicator', label: 'Primary Applicator' },
      { key: 'other_applicators', label: 'Other Applicators' },
      { key: 'biological_agent', label: 'Biological Agent' },
      { key: 'agent_life_stage', label: 'Bioagent Stage' },
      { key: 'release_time', label: 'Release Time' },
      { key: 'bioagent_source', label: 'Agent Source' },
      { key: 'release_quantity', label: 'Release Quantity' },
      { key: 'treatment_comments', label: 'Treatment Comments' },
      { key: 'release_utm_zone', label: 'UTM Zone' },
      { key: 'release_utm_easting', label: 'UTM Easting' },
      { key: 'release_utm_northing', label: 'UTM Northing' },
      { key: 'entered_by', label: 'Entered By' },
      { key: 'date_entered', label: 'Date Entered' },
      { key: 'updated_by', label: 'Updated By' },
      { key: 'date_updated', label: 'Date Updated' }
    ],
    monitoring_cols: [
      { key: 'inspection_date', label: 'Inspection Date' },
      { key: 'monitoring_paper_file_id', label: 'Monitoring Paper File ID' },
      { key: 'monitoring_agency', label: 'Agency' },
      { key: 'primary_surveyor', label: 'Primary Surveyor' },
      { key: 'other_surveyors', label: 'Other Surveyor(s)' },
      { key: 'biological_agent', label: 'Biological Agent' },
      { key: 'agent_count', label: 'Agent Count' },
      { key: 'plant_count', label: 'Plant Count' },
      { key: 'count_duration', label: 'Count Duration (min)' },
      { key: 'legacy_presence', label: 'Legacy Presence' },
      { key: 'foliar_feeding_damage', label: 'Foliar Feeding Damage' },
      { key: 'rootfeeding_damage', label: 'Root Feeding Damage' },
      { key: 'seedfeeding_damage', label: 'Seed Feeding Damage' },
      { key: 'oviposition_marks', label: 'Oviposition Marks' },
      { key: 'eggs_present', label: 'Eggs Present' },
      { key: 'pupae_present', label: 'Pupae Present' },
      { key: 'larvae_present', label: 'Larvae Present' },
      { key: 'adults_present', label: 'Adults Present' },
      { key: 'tunnels_present', label: 'Tunnels Present' },
      { key: 'monitoring_comments', label: 'Monitoring Comments' },
      { key: 'entered_by', label: 'Entered By' },
      { key: 'date_entered', label: 'Date Entered' },
      { key: 'updated_by', label: 'Updated By' },
      { key: 'date_updated', label: 'Date Updated' }
    ]
  },
  'chemical-treatments': {
    title: 'Chemical Treatments',
    has_monitoring: true,
    cols: [
      { key: 'id', label: 'Treatment ID' },
      { key: 'treatment_date', label: 'Treatment Date' },
      { key: 'treatment_paper_file_id', label: 'Paper File ID' },
      { key: 'invasive_plant', label: 'Invasive Plant' },
      { key: 'pmp_number', label: 'PMP Confirmation' },
      { key: 'service_licence_number', label: 'Service Licence Number' },
      { key: 'treatment_agency', label: 'Treatment Agency' },
      { key: 'employer', label: 'Employer' },
      { key: 'primary_applicator', label: 'Primary Applicator' },
      { key: 'other_applicators', label: 'Other Applicators' },
      { key: 'method', label: 'Method' },
      { key: 'herbicide', label: 'Herbicide' },
      { key: 'area_treated_hectares', label: 'Treated Area (ha)' },
      { key: 'application_rate_litres_per_hectare', label: 'Product Application Rate (L/ha)' },
      { key: 'amount_of_mix_used_litres', label: 'Amount of Mix Used (L)' },
      { key: 'dilution_percent', label: 'Dilution (%)' },
      { key: 'delivery_rate_litres_per_hectare', label: 'Delivery Rate (L/ha)' },
      { key: 'amount_of_undiluted_herbicide_used_litres', label: 'Amount of Undiluted Herbicide Used (L)' },
      { key: 'tank_mix', label: 'Tank Mix' },
      { key: 'wind_speed', label: 'Wind Speed (km/h)' },
      { key: 'wind_direction', label: 'Wind Direction (degrees)' },
      { key: 'temperature', label: 'Temperature (c)' },
      { key: 'humidity', label: 'Humidity (%)' },
      { key: 'treatment_comments', label: 'Treatment Comment' },
      { key: 'entered_by', label: 'Entered By' },
      { key: 'date_entered', label: 'Date Entered' },
      { key: 'updated_by', label: 'Updated By' },
      { key: 'date_updated', label: 'Date Updated' }
    ],
    monitoring_cols: [
      { key: 'inspection_date', label: 'Inspection Date' },
      { key: 'monitoring_paper_file_id', label: 'Paper File ID' },
      { key: 'monitoring_agency', label: 'Agency' },
      { key: 'efficacy_rating', label: 'Efficacy Rating' },
      { key: 'primary_surveyor', label: 'Primary Surveyor' },
      { key: 'other_surveyors', label: 'Other Surveyor(s)' },
      { key: 'monitoring_comments', label: 'Monitoring Comments' },
      { key: 'entered_by', label: 'Entered By' },
      { key: 'date_entered', label: 'Date Entered' },
      { key: 'updated_by', label: 'Updated By' },
      { key: 'date_updated', label: 'Date Updated' }
    ]
  },
  'mechanical-treatments': {
    title: 'Mechanical Treatments',
    has_monitoring: true,
    cols: [
      { key: 'id', label: 'Treatment ID' },
      { key: 'treatment_date', label: 'Treatment Date' },
      { key: 'site_paper_file_id', label: 'Paper File ID' },
      { key: 'invasive_plant', label: 'Invasive Plant' },
      { key: 'treatment_agency', label: 'Treatment Agency' },
      { key: 'employer', label: 'Employer' },
      { key: 'primary_applicator', label: 'Primary Applicator' },
      { key: 'other_applicators', label: 'Other Applicators' },
      { key: 'estimated_area_hectares', label: 'Treated Area (ha)' },
      { key: 'treatment_method', label: 'Method' },
      { key: 'treatment_comments', label: 'Treatment Comments' },
      { key: 'entered_by', label: 'Entered By' },
      { key: 'date_entered', label: 'Date Entered' },
      { key: 'updated_by', label: 'Updated By' },
      { key: 'date_updated', label: 'Date Updated' }
    ],
    monitoring_cols: [
      { key: 'inspection_date', label: 'Inspection Date' },
      { key: 'monitoring_paper_file_id', label: 'Paper File ID' },
      { key: 'monitoring_agency', label: 'Agency' },
      { key: 'efficacy_rating', label: 'Efficacy Rating' },
      { key: 'primary_surveyor', label: 'Primary Surveyor' },
      { key: 'other_surveyors', label: 'Other Surveyors' },
      { key: 'monitoring_comments', label: 'Monitoring Comments' },
      { key: 'entered_by', label: 'Entered By' },
      { key: 'date_entered', label: 'Date Entered' },
      { key: 'updated_by', label: 'Updated By' },
      { key: 'date_updated', label: 'Date Updated' }
    ]
  },
  surveys: {
    title: 'Survey Details',
    has_monitoring: false,
    cols: [
      { key: 'id', label: 'Survey ID' },
      { key: 'survey_date', label: 'Survey Date' },
      { key: 'invasive_plant', label: 'Invasive Plant' },
      { key: 'survey_paper_file_id', label: 'Survey Paper File ID' },
      { key: 'survey_type', label: 'Survey Type' },
      { key: 'primary_surveyor', label: 'Primary Surveyor' },
      { key: 'other_surveyors', label: 'Other Surveyors' },
      { key: 'survey_agency', label: 'Agency' },
      { key: 'employer', label: 'Employer' },
      { key: 'estimated_area_hectares', label: 'Estimated Area (ha)' },
      { key: 'density', label: 'Density' },
      { key: 'distribution', label: 'Distribution' },
      { key: 'survey_comments', label: 'Survey Comments' },
      { key: 'entered_by', label: 'Entered By' },
      { key: 'date_entered', label: 'Date Entered' },
      { key: 'updated_by', label: 'Updated By' },
      { key: 'date_updated', label: 'Date Updated' }
    ]
  }
};

export default summaryTableConfig;
export type { SummaryTableProps };
