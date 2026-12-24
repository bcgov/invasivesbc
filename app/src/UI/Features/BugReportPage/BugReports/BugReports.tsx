import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { BugReportRowOut } from 'api/api-schema';

import Alerts from 'state/actions/alerts/Alerts';
import { useDispatch } from 'utils/use_selector';
import { CustomNoRowsOverlay } from 'UI/Features/Admin/components/CustomNoRowsOverlay';
import Button from 'UI/Reusable/Button/Button';
import useBugReportPage from 'UI/Features/BugReportPage/bugReportPage.hooks';
import LoadingPage from 'UI/Features/SystemStatusPages/LoadingPage/LoadingPage';
import { alertMessages } from 'UI/Features/BugReportPage/bugReportPage.consts';
import 'UI/Features/BugReportPage/BugReports/bugReports.css';

const BugReports = () => {
  const { fetchBugReports } = useBugReportPage();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [rows, setRows] = useState<BugReportRowOut[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const load = async () => {
    try {
      const res = await fetchBugReports();
      if (res?.ok) {
        const reports = await res.json();
        setRows(reports.entries);
      }
    } catch (e) {
      dispatch(Alerts.create(alertMessages.fetch_all_fail));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const requestColumns: GridColDef[] = [
    { field: 'id', headerName: 'ID', width: 80 },
    {
      field: 'date',
      headerName: 'Date',
      width: 120
    },
    {
      field: 'time',
      headerName: 'Time',
      width: 120
    },
    { field: 'title', headerName: 'Title', width: 200 },
    { field: 'reproducible', headerName: 'Reproducible', width: 120 },
    { field: 'issue_type', headerName: 'Issue Type', width: 200 },
    { field: 'device', headerName: 'Device', width: 100 },
    { field: 'offline_online', headerName: 'Offline or Online', width: 120 },
    { field: 'has_attachments', headerName: 'Attachments', width: 100 },
    {
      field: 'status',
      headerName: 'Status',
      width: 100
    },
    {
      cellClassName: 'grid-action-cell',
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      renderCell: (row) => renderViewReportButton(row)
    }
    // TODO: Add action to update status of report (closed, resolved)
  ];

  const renderViewReportButton = (params: GridRenderCellParams) => {
    return (
      <Button
        variant="contained"
        color="primary"
        onClick={() => {
          navigate(`/Admin/bugReports/${params.row.id}`);
        }}
      >
        View
      </Button>
    );
  };

  if (loading) {
    return <LoadingPage borderless msg="Fetching bug reports..." />;
  }

  return (
    <div id="bug-reports-page">
      <h2>Bug Reports</h2>

      <DataGrid
        initialState={{
          sorting: {
            sortModel: [{ field: 'id', sort: 'desc' }]
          }
        }}
        loading={loading}
        slots={{
          noRowsOverlay: CustomNoRowsOverlay
        }}
        rows={rows}
        columns={requestColumns}
      />
    </div>
  );
};

export default BugReports;
