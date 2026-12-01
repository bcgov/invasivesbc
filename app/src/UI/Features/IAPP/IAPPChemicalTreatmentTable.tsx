import { IappChemicalTreatmentRowOut } from 'api/api-schema';
import Accordion from 'UI/Reusable/Accordion/Accordion';
import StyledTable from 'UI/Reusable/StyledTable/StyledTable';

type PropTypes = {
  rows: Array<IappChemicalTreatmentRowOut>;
};
const IAPPChemicalTreatmentTable = ({ rows = [] }: PropTypes) => {
  console.log(rows);
  const cols = [
    { key: 'chemicaltreatmentid', label: 'Treatment ID' },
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
  ];

  if (rows.length === 0) return;
  return (
    <Accordion title={`Chemical Treatment (${rows.length})`} initState={rows.length > 0}>
      <StyledTable>
        <thead>
          <tr>
            {cols.map(({ label }) => (
              <th>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr>
              {cols.map(({ key }) => (
                <td>{r?.[key] || <span className="null-value" aria-hidden={true} />}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </StyledTable>
    </Accordion>
  );
};

export default IAPPChemicalTreatmentTable;
