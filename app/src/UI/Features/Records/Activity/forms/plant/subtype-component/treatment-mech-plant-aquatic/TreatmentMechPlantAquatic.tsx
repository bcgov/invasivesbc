import { useFormContext } from 'react-hook-form';
import { ActivitySubtypes } from 'sharedAPI';
import { AquaticMechTreatment } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import { useSelector } from 'utils/use_selector';
import ArrayField from 'UI/Features/Records/Activity/forms/common/ArrayField/ArrayField';
import getDefaultFormState from 'UI/Features/Records/Activity/forms/plant/builders/getDefaultState';
import {
  checkSum,
  lessThanEqual,
  minArrayLength,
  noRepeatKey,
  greaterThan,
  distinctEntries,
  isValidInteger
} from 'UI/Features/Records/Activity/forms/common/validators';
import SingleSelect from 'UI/Features/Records/Activity/forms/common/SingleSelect/SingleSelect';
import tooltips from 'UI/Features/Records/Activity/forms/plant/content/tooltips';
import NumberInput from 'UI/Features/Records/Activity/forms/common/NumberInput/NumberInput';
import { Width } from 'UI/Features/Records/Activity/forms/common/utils';
import Fieldset from 'UI/Features/Records/Activity/forms/common/Fieldset/Fieldset';
import TextInput from 'UI/Features/Records/Activity/forms/common/TextInput/TextInput';
import useFieldPath from 'UI/Features/Records/Activity/forms/plant/hooks/useFieldPath';
import TreatmentMechPlantEntry from 'UI/Features/Records/Activity/forms/plant/subtype-component/common/TreatmentMechPlantEntry';

const TreatmentMechPlantAquatic = () => {
  const {
    register,
    formState: { errors }
  } = useFormContext<AquaticMechTreatment>();
  const codes = useSelector((state) => state.ActivityPage.formCodes);
  const { getPath } = useFieldPath<AquaticMechTreatment>('subtype_data');
  return (
    <>
      <Fieldset label={'Authorization'}>
        <TextInput
          label={'Authorization Information'}
          tooltip={tooltips.plant.waterbody.authorization_info}
          {...register(getPath('authorization_information'))}
        />
      </Fieldset>

      {/* Start of Shoreline Types */}
      <ArrayField<AquaticMechTreatment, 'subtype_data.shoreline_types'>
        label={'Shoreline Types'}
        name="subtype_data.shoreline_types"
        emptyValue={
          (
            getDefaultFormState(ActivitySubtypes.Treatment_Mechanical_Plant_Aquatic)
              .subtype_data as AquaticMechTreatment['subtype_data']
          ).shoreline_types[0]
        }
        rules={{
          validate: {
            minLength: (val) => minArrayLength(val, 1),
            totalPercent: (val) => checkSum(val, 100, { key: 'percent_covered', readable: 'percent covered' }),
            noRepeatTypes: (val) => noRepeatKey(val, 'shoreline_type', 'Shoreline Type')
          }
        }}
        renderRow={(index) => (
          <>
            <SingleSelect
              label="Shoreline Type"
              options={codes.ShorelineTypeCode}
              tooltip={tooltips.plant.waterbody.shoreline_type}
              name={getPath(`shoreline_types.${index}.shoreline_type`)}
              rules={{ required: true }}
              required
              width={Width.Half}
            />
            <NumberInput
              label="Percent Covered"
              type="number"
              required
              width={Width.Half}
              tooltip={tooltips.plant.waterbody.shoreline_percent}
              error={errors.subtype_data?.shoreline_types?.[index]?.percent_covered}
              {...register(getPath(`shoreline_types.${index}.percent_covered`), {
                required: true,
                valueAsNumber: true,
                validate: {
                  isValidInteger: (val) => isValidInteger(val),
                  min: (val) => greaterThan(val, 0),
                  max: (val) => lessThanEqual(val, 100)
                }
              })}
            />
          </>
        )}
      />
      {/* Start of Aquatic Entries  */}
      <ArrayField<AquaticMechTreatment, 'subtype_data.entries'>
        name={'subtype_data.entries'}
        label="Entries"
        emptyValue={
          (getDefaultFormState(ActivitySubtypes.Treatment_Mechanical_Plant_Aquatic) as AquaticMechTreatment)
            .subtype_data.entries[0]
        }
        rules={{
          validate: {
            minLength: (val) => minArrayLength(val, 1),
            noRepeatMethodsOnPlants: (val) =>
              distinctEntries(
                val,
                ['invasive_plant', 'mechanical_method'],
                'Entries must contain a unique Invasive Plant / Mechanical Method combination'
              )
          }
        }}
        renderRow={(index) => <TreatmentMechPlantEntry type="aquatic" index={index} />}
      />
    </>
  );
};

export default TreatmentMechPlantAquatic;
