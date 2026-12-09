import { ActivitySubtypesShortLabels } from 'sharedAPI';
import { ReactNode, useContext } from 'react';
import moment from 'moment';
import Fieldset from '../Fieldset/Fieldset';
import ChangeHistory from '../ChangeHistory/ChangeHistory';
import { MetadataContext } from 'UI/Features/Records/Activity/forms/plant/ActivityForm/context';
import { useFormContext, useWatch } from 'react-hook-form';
import { FormSchema } from 'UI/Features/Records/Activity/forms/plant/interfaces';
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

const RecordMetadata = () => {
  const { control } = useFormContext<FormSchema>();
  const meta = useContext(MetadataContext)?.metadata;
  const [short_id, form_status, subtype, date, type] = useWatch({
    control,
    name: ['short_id', 'form_status', 'subtype', 'date', 'type']
  });

  return (
    <Fieldset label={'Overview'}>
      <div className="metadata-wrapper">
        <dl id="record-metadata">
          <Info term={'Record ID'} definition={short_id} />
          <Info term={'Form Status'} definition={form_status} />
          <Info term={'Activity Type'} definition={type} />
          <Info term={'Activity Subtype'} definition={ActivitySubtypesShortLabels?.[subtype]} />
          <Info term={'Date of Activity'} definition={date} />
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
