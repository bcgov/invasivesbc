import { ReactNode } from 'react';
import Spinner from 'UI/Reusable/Spinner/Spinner';
import BackButton from 'UI/Reusable/BackButton/BackButton';
import './loadingPage.css';

/**
 * @param {ReactNode} msg Optional message override for Loading Pages
 */
type PropTypes = {
  msg?: ReactNode | string;
  borderless?: boolean;
};

const LoadingPage = ({ msg, borderless = false }: PropTypes) => {
  if (borderless) {
    return (
      <div id="system-status-borderless-loading">
        {msg ? msg : <p>Getting requested data...</p>}
        <Spinner />
      </div>
    );
  }
  return (
    <div id="system-status-loading">
      <BackButton className="back-btn" />
      <div className="content">
        {msg ? msg : <p>Getting requested data...</p>}
        <Spinner />
      </div>
    </div>
  );
};
export default LoadingPage;
