import { get, useFormContext, useWatch } from 'react-hook-form';
import { FormSchema } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import ArrayField from 'UI/Features/Records/Activity/forms/common/ArrayField/ArrayField';
import {
  minArrayLength,
  isValidPacNumber,
  trimPacNumber,
  PAC_NUMBER_MAX_LENGTH
} from 'UI/Features/Records/Activity/forms/common/validators';
import TextInput from 'UI/Features/Records/Activity/forms/common/TextInput/TextInput';
import { Width } from 'UI/Features/Records/Activity/forms/common/utils';
import tooltips from 'UI/Features/Records/Activity/forms/plant/content/tooltips';
import getDefaultFormState from 'UI/Features/Records/Activity/forms/plant/builders/getDefaultState';
import { ActivitySubtypes } from 'sharedAPI';

const Participants = () => {
  const {
    register,
    control,
    formState: { errors, disabled }
  } = useFormContext<FormSchema>();

  const subtype = useWatch({ control, name: 'subtype' });
  const requiresPacNumber =
    subtype &&
    [ActivitySubtypes.Treatment_Chemical_Plant_Aquatic, ActivitySubtypes.Treatment_Chemical_Plant_Terrestrial].includes(
      subtype
    );

  return (
    <ArrayField<FormSchema, 'participants'>
      name="participants"
      label={'Participants'}
      tooltip={tooltips.basic.participant}
      emptyValue={getDefaultFormState(subtype!).participants[0]}
      rules={{ validate: (val) => minArrayLength(val, 1) }}
      renderRow={(index) => (
        <>
          <TextInput
            disabled={disabled}
            error={get(errors, `participants.${index}.name`)}
            id={`participants.${index}.name`}
            label={'Name'}
            required
            width={requiresPacNumber ? Width.Half : Width.Full}
            {...register(`participants.${index}.name`, { required: true })}
          />
          {requiresPacNumber && (
            <TextInput
              disabled={disabled}
              id={`participants.${index}.pac_number`}
              inputMode="numeric"
              maxLength={PAC_NUMBER_MAX_LENGTH}
              label="Pesticide Applicator Certificate Number"
              tooltip={tooltips.basic.pac_number}
              width={Width.Half}
              error={get(errors, `participants.${index}.pac_number`)}
              {...register(`participants.${index}.pac_number`, {
                setValueAs: trimPacNumber,
                validate: (val) => isValidPacNumber(val)
              })}
            />
          )}
        </>
      )}
    />
  );
};

export default Participants;
