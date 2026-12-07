import Accordion from 'UI/Reusable/Accordion/Accordion';
import StyledTable from 'UI/Reusable/StyledTable/StyledTable';
import summaryTableConfig, { SummaryTableProps } from './summaryTableConfig';

const IAPPSummaryTable = ({ rows, type }: SummaryTableProps) => {
  const config = summaryTableConfig[type];
  if (!config) return;
  const cols = config.cols;

  if (!cols) return;
  return (
    <Accordion title={`${config.title} (${rows.length})`} initState={rows.length > 0}>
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
export default IAPPSummaryTable;
