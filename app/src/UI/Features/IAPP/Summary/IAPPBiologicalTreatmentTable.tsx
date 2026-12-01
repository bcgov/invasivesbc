import { IappBiologicalTreatmentOut } from 'api/api-schema';
import Accordion from 'UI/Reusable/Accordion/Accordion';
import StyledTable from 'UI/Reusable/StyledTable/StyledTable';

type PropTypes = {
  rows: Array<IappBiologicalTreatmentOut>;
};
const IAPPBiologicalTreatmentTable = ({ rows = [] }: PropTypes) => {
  const cols = [
    { key: 'biotreatmentid', label: 'Treatment ID' },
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
  ];

  if (rows.length === 0) return;
  return (
    <Accordion title={`Biological Treatment (${rows.length})`} initState={rows.length > 0}>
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

export default IAPPBiologicalTreatmentTable;
