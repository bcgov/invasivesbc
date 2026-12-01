import { IappMechanicalTreatmentRowOut } from 'api/api-schema';
import Accordion from 'UI/Reusable/Accordion/Accordion';
import StyledTable from 'UI/Reusable/StyledTable/StyledTable';

type PropTypes = {
  rows: Array<IappMechanicalTreatmentRowOut>;
};
const IAPPMechTreatmentTable = ({ rows = [] }: PropTypes) => {
  const cols = [
    { key: 'mechanicaltreatmentid', label: 'Treatment ID' },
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
  ];

  if (rows.length === 0) return;
  return (
    <Accordion title={`Mechanical Treatment (${rows.length})`} initState={rows.length > 0}>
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

export default IAPPMechTreatmentTable;
