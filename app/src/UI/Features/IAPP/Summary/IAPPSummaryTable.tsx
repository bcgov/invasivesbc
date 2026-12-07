import Accordion from 'UI/Reusable/Accordion/Accordion';
import StyledTable from 'UI/Reusable/StyledTable/StyledTable';
import summaryTableConfig, { SummaryTableProps } from './summaryTableConfig';
import StyledModal from 'UI/Reusable/StyledModal/StyledModal';
import { useState, Fragment } from 'react';
import Button from 'UI/Reusable/Button/Button';

const MonitoringModal = ({ cols, entry, onClose, open }) => (
  <StyledModal open={open} onClose={onClose}>
    <div className="header">Monitoring Records</div>
    <div className="body summary-modal-content">
      <StyledTable>
        <thead>
          <tr>
            {cols?.map((c) => (
              <th key={c.key}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entry?.monitoring.map((r) => (
            <tr>
              {cols.map(({ key }) => (
                <td>{r?.[key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </StyledTable>
    </div>
    <div className="control">
      <Button variant="none" onClick={onClose}>
        Close
      </Button>
    </div>
  </StyledModal>
);

const IAPPSummaryTable = ({ rows, type }: SummaryTableProps) => {
  const config = summaryTableConfig[type];
  if (!config) return;
  const [open, setOpen] = useState<boolean>(false);
  const [activeEntry, setActiveEntry] = useState<Record<PropertyKey, SummaryTableProps['rows'][number]>>();
  const cols = config.cols;
  const handleClose = () => {
    setOpen(false);
    setActiveEntry(undefined);
  };
  const handleOpen = (e) => {
    if (!e) return;
    setActiveEntry(e);
    setOpen(true);
  };
  if (!cols) return;
  return (
    <Fragment>
      {config.has_monitoring && (
        <MonitoringModal onClose={handleClose} entry={activeEntry} cols={config?.monitoring_cols} open={open} />
      )}
      <Accordion title={`${config.title} (${rows.length})`} initState={rows.length > 0}>
        <StyledTable>
          <thead>
            <tr>
              {config.has_monitoring && <th>Monitoring</th>}
              {cols.map(({ label }) => (
                <th>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const disable = 'monitoring' in r && r.monitoring.length === 0;
              return (
                <tr key={r.id}>
                  {config.has_monitoring && (
                    <td>
                      <Button disabled={disable} variant="outlined" onClick={() => handleOpen(r)}>
                        {!disable ? 'View Records' : 'No Records'}
                      </Button>
                    </td>
                  )}
                  {cols.map(({ key }) => (
                    <td key={key}>{r?.[key] || <span className="null-value" aria-hidden={true} />}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </StyledTable>
      </Accordion>
    </Fragment>
  );
};
export default IAPPSummaryTable;
