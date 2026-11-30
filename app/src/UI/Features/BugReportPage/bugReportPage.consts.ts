import { AlertSeverity, AlertSubjects } from 'constants/alertEnums';
import AlertMessage from 'interfaces/AlertMessage';

export const alertMessages: Record<PropertyKey, AlertMessage> = {
  fail: {
    content: 'Could not fetch bug report details. Please try again.',
    severity: AlertSeverity.Error,
    subject: AlertSubjects.Form,
    autoClose: 3
  }
};
