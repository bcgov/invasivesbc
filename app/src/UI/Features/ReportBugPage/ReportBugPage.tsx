import { CreateBugReportInSchema } from 'api/api-schema';
import { useForm, FormProvider } from 'react-hook-form';

import { defaultSchema } from 'UI/Features/ReportBugPage/reportBugPage.consts';
import ReportBugForm from 'UI/Features/ReportBugPage/ReportBugForm';
import OverlayContentWrapper from 'UI/Reusable/OverlayContentWrapper/OverlayContentWrapper';
import 'UI/Features/ReportBugPage/reportBugPage.css';

const ReportBugPage = () => {
  const methods = useForm<CreateBugReportInSchema>({
    mode: 'onChange',
    defaultValues: defaultSchema
  });

  return (
    <OverlayContentWrapper>
      <div id="report-bug-page">
        <div className="header">
          <h1>Report a Bug</h1>
          <p>{'(Submitted reports are not anonymous)'}</p>
        </div>
        <FormProvider {...methods}>
          <ReportBugForm />
        </FormProvider>
      </div>
    </OverlayContentWrapper>
  );
};

export default ReportBugPage;
