import { IappBiologicalDispersalRowOut } from 'api/api-schema';
import Accordion from 'UI/Reusable/Accordion/Accordion';
import StyledTable from 'UI/Reusable/StyledTable/StyledTable';

type PropTypes = {
  rows: Array<IappBiologicalDispersalRowOut>;
};
const IAPPBiologicalDispersalTable = ({ rows = [] }: PropTypes) => {
  const cols = [
    { key: 'biologicaldispersalid', label: 'Dispersal ID' },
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
  ];

  if (rows.length === 0) return;
  return (
    <Accordion title={`Biological Dispersal (${rows.length})`} initState={rows.length > 0}>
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

export default IAPPBiologicalDispersalTable;
