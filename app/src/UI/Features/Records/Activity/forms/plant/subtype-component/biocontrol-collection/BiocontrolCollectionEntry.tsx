import { get, useFormContext, useWatch } from 'react-hook-form';
import { useEffect } from 'react';
import { BiocontrolCollectionSchema } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import { useSelector } from 'utils/use_selector';
import SingleSelect from 'UI/Features/Records/Activity/forms/common/SingleSelect/SingleSelect';
import tooltips from 'UI/Features/Records/Activity/forms/plant/content/tooltips';
import { Width } from 'UI/Features/Records/Activity/forms/common/utils';
import NumberInput from 'UI/Features/Records/Activity/forms/common/NumberInput/NumberInput';
import { MonitoringType } from 'UI/Features/Records/Activity/forms/enums';
import {
  greaterThanEqual,
  isValidInteger,
  lessThanEqual,
  noFutureDate
} from 'UI/Features/Records/Activity/forms/common/validators';
import TextArea from 'UI/Features/Records/Activity/forms/common/TextArea/TextArea';
import FormSpacer from 'UI/Features/Records/Activity/forms/common/FormSpacer/FormSpacer';
import BiocontrolCount from 'UI/Features/Records/Activity/forms/plant/subtype-component/common/BiocontrolCount';
import useFilteredInvasivePlantCodes from 'UI/Features/Records/Activity/forms/plant/hooks/useFilteredInvasivePlantCodes';
import useFilteredBiocontrolCodes from 'UI/Features/Records/Activity/forms/plant/hooks/useFilteredBiocontrolCodes';
import DateInput from 'UI/Features/Records/Activity/forms/common/DateInput/DateInput';
import useFieldPath from 'UI/Features/Records/Activity/forms/plant/hooks/useFieldPath';

type PropTypes = {
  index: number;
};
const BiocontrolCollectionEntry = ({ index }: PropTypes) => {
  const validateMonitoringStartStopTimes = (_, formValues) => {
    const startTime = formValues.subtype_data?.entries?.[index]?.start_time_collecting;
    const stopTime = formValues.subtype_data?.entries?.[index]?.end_time_collecting;
    if (!startTime || !stopTime || startTime <= stopTime) return true;
    return 'Start time must be before stop time.';
  };
  const {
    control,
    register,
    setValue,
    formState: { errors, isDirty }
  } = useFormContext<BiocontrolCollectionSchema>();
  const { getPath } = useFieldPath<BiocontrolCollectionSchema>(`subtype_data.entries.${index}`);

  const SWEEP_COUNT_CODE = 'Cs';
  const codes = useSelector((state) => state.ActivityPage.formCodes);
  const selectedPlant = useWatch({ control, name: getPath('invasive_plant') });
  const selectedAgent = useWatch({ control, name: getPath('biocontrol_agent') });
  const collectionType = useWatch({ control, name: getPath('collection_type') });
  const collectionMethod = useWatch({ control, name: getPath('collection_method') });
  const { terrestrialPlantOptionsWithAgents } = useFilteredInvasivePlantCodes();
  const { agentOptionsForChosenPlant } = useFilteredBiocontrolCodes(selectedPlant);

  useEffect(() => {
    const currentSelectionNoLongerValid =
      selectedAgent && !agentOptionsForChosenPlant.some(({ code }) => code === selectedAgent);
    if (currentSelectionNoLongerValid && isDirty) {
      setValue(getPath('biocontrol_agent'), '');
    }
  }, [agentOptionsForChosenPlant]);

  return (
    <>
      <SingleSelect
        label={'Invasive Plant'}
        options={terrestrialPlantOptionsWithAgents}
        tooltip={tooltips.plant.invasive_plant}
        rules={{ required: true }}
        width={Width.Half}
        name={getPath('invasive_plant')}
        required
      />
      <SingleSelect
        label={'Biological Control Agent'}
        required
        tooltip={tooltips.plant.biocontrol.agent}
        options={agentOptionsForChosenPlant}
        noOptionsMessage="Select an Invasive Plant to see options"
        rules={{ required: true }}
        width={Width.Half}
        name={getPath('biocontrol_agent')}
      />
      <NumberInput
        label={'Historical IAPP Site ID'}
        width={Width.Half}
        tooltip={tooltips.basic.historical_iapp}
        error={get(errors, getPath('historical_iapp_site'))}
        {...register(getPath('historical_iapp_site'), {
          valueAsNumber: true,
          validate: (val) => isValidInteger(val)
        })}
      />
      <FormSpacer width={Width.Half} />
      <SingleSelect
        label={'Collection Type'}
        name={getPath('collection_type')}
        options={MonitoringType}
        required
        tooltip={tooltips.plant.biocontrol.monitoring.type}
        width={Width.Half}
      />
      {/* Collection Type Follow Up Fields */}
      {collectionType === 'Timed' && (
        <NumberInput
          error={get(errors, getPath('time_collection_duration_minutes'))}
          label={'Count duration (Minutes)'}
          tooltip={tooltips.plant.biocontrol.monitoring.count}
          width={Width.Half}
          {...register(getPath('time_collection_duration_minutes'), {
            valueAsNumber: true,
            shouldUnregister: true,
            validate: {
              isValidInteger: (val) => isValidInteger(val),
              min: (val) => greaterThanEqual(val, 1)
            }
          })}
        />
      )}
      {collectionType === 'Count' && (
        <NumberInput
          error={get(errors, getPath('plant_count_collection'))}
          label={'Plant Count'}
          width={Width.Half}
          {...register(getPath('plant_count_collection'), {
            valueAsNumber: true,
            shouldUnregister: true,
            validate: {
              isValidInteger: (val) => isValidInteger(val),
              min: (val) => greaterThanEqual(val, 1)
            }
          })}
        />
      )}
      {/* Leave empty slot if none selected to avoid whole section changing slot position */}
      {!collectionType && <FormSpacer width={Width.Half} />}
      <SingleSelect
        label={'Collection Method'}
        name={getPath('collection_method')}
        options={codes?.BioAgentCollectionMethodCode}
        required
        width={Width.Half}
      />
      {collectionMethod === SWEEP_COUNT_CODE ? (
        <NumberInput
          error={get(errors, getPath('number_of_sweeps'))}
          label={'Number of Sweeps'}
          required
          width={Width.Half}
          {...register(getPath('number_of_sweeps'), {
            required: true,
            valueAsNumber: true,
            shouldUnregister: true,
            validate: {
              isValidInteger: (val) => isValidInteger(val),
              min: (val) => greaterThanEqual(val, 1)
            }
          })}
        />
      ) : (
        <FormSpacer width={Width.Half} />
      )}
      <DateInput
        includeTime
        label="Start Time Collecting"
        name={getPath('start_time_collecting')}
        required
        width={Width.Half}
        rules={{
          deps: [getPath('end_time_collecting')],
          required: true,
          validate: {
            noFutureData: (val) => noFutureDate(val),
            startBeforeStop: validateMonitoringStartStopTimes
          }
        }}
      />
      <DateInput
        includeTime
        label="Stop Time Collecting"
        name={getPath('end_time_collecting')}
        required
        width={Width.Half}
        rules={{
          deps: [getPath('start_time_collecting')],
          required: true,
          validate: {
            noFutureData: (val) => noFutureDate(val),
            startBeforeStop: validateMonitoringStartStopTimes
          }
        }}
      />
      <TextArea
        label={'Comment'}
        tooltip={tooltips.basic.comment}
        width={Width.Half}
        error={get(errors, getPath('comment'))}
        {...register(getPath('comment'), {
          validate: {
            max: (v) => lessThanEqual(v, 16384)
          }
        })}
      />
      <FormSpacer width={Width.Half} />
      <BiocontrolCount index={index} />
      <BiocontrolCount estimate index={index} />
    </>
  );
};

export default BiocontrolCollectionEntry;
