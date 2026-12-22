import Fieldset from 'UI/Features/Records/Activity/forms/common/Fieldset/Fieldset';
import RecordTable from 'UI/Features/Records/RecordSet/RecordTable/RecordTable';
import { useContext } from 'react';
import { MetadataContext } from '../context';

/**
 * @desc Display for Records that LINK TO this record.
 */
const LinkingActivities = () => {
  const TOOLTIP = 'This list shows other activities that have added this record as a linked activity.';
  const { metadata } = useContext(MetadataContext);
  const linkingActivities = metadata?.linking_activities;

  if (!linkingActivities || linkingActivities.length === 0) return null;
  return (
    <Fieldset label={'Referenced By'} tooltip={TOOLTIP}>
      <RecordTable type={'Activity'} data={linkingActivities} />
    </Fieldset>
  );
};

export default LinkingActivities;
