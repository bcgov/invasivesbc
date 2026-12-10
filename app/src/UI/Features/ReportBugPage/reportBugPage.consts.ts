import { CreateBugReportInSchema } from 'api/api-schema';
import { AlertSeverity, AlertSubjects } from 'constants/alertEnums';
import AlertMessage from 'interfaces/AlertMessage';

export const defaultSchema: CreateBugReportInSchema = {
  description: '',
  device: 'Unknown',
  files: [],
  reproducible: false,
  expected_behavior: '',
  offline: false,
  online: false,
  issue_type: '',
  title: ''
};

export const alertMessages: Record<PropertyKey, AlertMessage> = {
  report_success: {
    content: 'Your bug report has been submitted.',
    severity: AlertSeverity.Success,
    subject: AlertSubjects.Form,
    autoClose: 3
  },
  report_fail: {
    content: 'Failed to submit report. Please try again.',
    severity: AlertSeverity.Error,
    subject: AlertSubjects.Form,
    autoClose: 3
  },
  choose_image_fail: {
    content: 'Failed to get image. Please try again.',
    severity: AlertSeverity.Error,
    subject: AlertSubjects.Form,
    autoClose: 3
  },
  upload_image_fail: {
    content: 'Failed to upload image. Please try again.',
    severity: AlertSeverity.Error,
    subject: AlertSubjects.Form,
    autoClose: 3
  },
  report_files_fail: {
    content: `Your report could not be submitted because the images could not be saved. Please try again.`,
    severity: AlertSeverity.Warning,
    subject: AlertSubjects.Form,
    autoClose: 3
  }
};
