import { ActivitySubtypesShortLabels } from 'sharedAPI';
import { ReactNode } from 'react';
import moment from 'moment';
import Fieldset from '../Fieldset/Fieldset';
import { FormSchema } from '../../plant/interfaces';
import ChangeHistory from '../ChangeHistory/ChangeHistory';
import { useSelector } from 'utils/use_selector';
import { PlantRecordWithMetadataOut } from 'api/api-schema';
import './recordMetadata.css';

type InfoProps = {
  term: string;
  definition?: string | number | ReactNode;
};
const Info = ({ term, definition }: InfoProps) => {
  if (!definition) return;
  return (
    <div className="list-item">
      <dt>{term}</dt>
      <dd>{definition}</dd>
    </div>
  );
};

type PropTypes = {
  formState: FormSchema;
  metadata?: PlantRecordWithMetadataOut['metadata'];
};
const RecordMetadata = ({ formState, metadata }: PropTypes) => {
  const meta = useSelector((state) => metadata ?? state.ActivityPage.formMetadata);

  return (
    <Fieldset label={'Overview'}>
      <div className="metadata-wrapper">
        <dl id="record-metadata">
          <Info term={'Record ID'} definition={formState?.short_id} />
          <Info term={'Form Status'} definition={formState?.form_status} />
          <Info term={'Activity Type'} definition={formState?.type} />
          <Info term={'Activity Subtype'} definition={ActivitySubtypesShortLabels[formState?.subtype]} />
          <Info term={'Date of Activity'} definition={formState?.date} />
          <Info term={'Created By'} definition={meta?.created_by} />
          <Info term={'Updated By'} definition={meta?.updated_by} />
          {meta?.created_date && (
            <Info term={'Created At'} definition={moment(meta?.created_date).format('YYYY-MM-DD')} />
          )}
          <Info term={'Batch ID'} definition={meta?.batch_id} />
          <Info term={'Invasive Plant'} definition={meta?.plants} />
          <Info term={'Positive Plant'} definition={meta?.positive_plants} />
          <Info term={'Negative Plant'} definition={meta?.negative_plants} />
          <Info term={'Record History'} definition={<ChangeHistory />} />
        </dl>
      </div>
    </Fieldset>
  );
};
export default RecordMetadata;
