import { AlertSeverity, AlertSubjects } from 'constants/alertEnums';
import AlertMessage from 'interfaces/AlertMessage';

export const alertMessages: Record<PropertyKey, AlertMessage> = {
  fetch_all_fail: {
    content: 'Could not fetch bug reports. Please try again.',
    severity: AlertSeverity.Error,
    subject: AlertSubjects.Form,
    autoClose: 3
  },
  fetch_one_fail: {
    content: 'Could not fetch bug report details. Please try again.',
    severity: AlertSeverity.Error,
    subject: AlertSubjects.Form,
    autoClose: 3
  }
};
