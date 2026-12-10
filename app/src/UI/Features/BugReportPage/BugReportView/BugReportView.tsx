import { Divider } from '@mui/material';
import { ReactNode, useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';

import { SingleBugReportOut } from 'api/api-schema';
import { useDispatch } from 'utils/use_selector';
import Alerts from 'state/actions/alerts/Alerts';
import useBugReportPage from 'UI/Features/BugReportPage/bugReportPage.hooks';
import OverlayContentWrapper from 'UI/Reusable/OverlayContentWrapper/OverlayContentWrapper';
import LoadingPage from 'UI/Features/SystemStatusPages/LoadingPage/LoadingPage';
import { alertMessages } from 'UI/Features/BugReportPage/bugReportPage.consts';
import Image from 'UI/Reusable/Image/Image';
import 'UI/Features/BugReportPage/BugReportView/bugReportView.css';

type InfoProps = {
  term: string;
  columnView?: boolean;
  definition?: string | number | ReactNode;
};

const Info = ({ term, columnView, definition }: InfoProps) => {
  if (!definition) return;
  return (
    <div className={`list-item ${columnView ? 'column' : ''}`} key={term}>
      <dt>{term}:</dt>
      <dd>{definition}</dd>
    </div>
  );
};

// TODO - Add ability to change status of ticket (Closed, Resolved) and view uploaded screenshots/videos
const BugReportView = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [reportDetails, setReportDetails] = useState<SingleBugReportOut | null>(null);
  const { fetchBugReportById } = useBugReportPage();
  const dispatch = useDispatch();
  const { reportId } = useParams<{ reportId: string }>();

  const load = useCallback(async () => {
    if (!reportId) return;

    try {
      const res = await fetchBugReportById(Number(reportId));
      if (res?.ok) {
        const report = await res.json();
        setReportDetails(report);
      }
    } catch (e) {
      dispatch(Alerts.create(alertMessages.fail));
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    if (reportId) load();
  }, [load]);

  if (loading) return <LoadingPage borderless />;

  return (
    <OverlayContentWrapper backButton>
      <div className="bug-report-wrapper">
        <h3 id="form-dialog-title">Bug Report</h3>
        <Divider />
        <div className="bug-report-content">
          <dl>
            <Info term="Title" definition={reportDetails?.title} />
            <Info term="Description" definition={reportDetails?.description} />
            <Info term="Expected behavior" definition={reportDetails?.expected_behavior} />
            <Info term="Device" definition={reportDetails?.device} />
            <Info term="Reproducible" definition={reportDetails?.reproducible ? 'Yes' : 'No'} />
            <Info term="Happening Offline?" definition={reportDetails?.offline ? 'Yes' : 'No'} />
            <Info term="Happening Online?" definition={reportDetails?.online ? 'Yes' : 'No'} />
            <Info term="Issue type" definition={reportDetails?.issue_type} />
            <br />
            {!!reportDetails?.files.length && (
              <Info
                term="Screenshots"
                columnView
                definition={
                  <div className="screenshots-wrapper">
                    {reportDetails?.files?.map((file, index) => (
                      <Image description={`image_${index}`} height={100} image_src={file} key={`${file}`} width={100} />
                    ))}
                  </div>
                }
              />
            )}
          </dl>
        </div>
      </div>
    </OverlayContentWrapper>
  );
};

export default BugReportView;
