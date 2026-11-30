import { IappSurveyRowOut } from 'api/api-schema';
import Accordion from 'UI/Reusable/Accordion/Accordion';
import StyledTable from 'UI/Reusable/StyledTable/StyledTable';

type PropTypes = {
  rows: Array<Record<PropertyKey, IappSurveyRowOut>>;
};
type IAPPSurveyRow = {
  key: keyof IappSurveyRowOut;
  label: string;
};
const IAPPSurveyTable = ({ rows = [] }: PropTypes) => {
  const cols: Array<IAPPSurveyRow> = [
    { key: 'surveyid', label: 'Survey ID' },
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
  ];

  if (rows.length === 0) return;
  return (
    <Accordion title={`Survey Details (${rows.length})`} initState={rows.length > 0}>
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
            <tr key={r.surveyid.toString()}>
              {cols.map(({ key }) => (
                <td>{r?.[key]?.toString() ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </StyledTable>
    </Accordion>
  );
};

export default IAPPSurveyTable;
