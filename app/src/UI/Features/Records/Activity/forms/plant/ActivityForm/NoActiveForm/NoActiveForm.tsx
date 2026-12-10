import { NavLink } from 'react-router';
import UserSettings from 'state/actions/userSettings/UserSettings';
import { useDispatch } from 'utils/use_selector';

const NoActiveForm = () => {
  const handleCreateNewRecord = () => {
    dispatch(UserSettings.openNewRecordDialogue());
  };

  const dispatch = useDispatch();

  return (
    <div className="activity-page">
      <p>No active form found. Please create one or select an existing record to begin.</p>
      <div className="alternate-options">
        <button onClick={handleCreateNewRecord}>Create New Record</button>
        <NavLink to="/Records">Go to Records</NavLink>
      </div>
    </div>
  );
};

export default NoActiveForm;
