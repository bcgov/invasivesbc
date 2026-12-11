import { ActivitySubtypes } from 'sharedAPI';
import ArrayField from 'UI/Features/Records/Activity/forms/common/ArrayField/ArrayField';
import getDefaultFormState from 'UI/Features/Records/Activity/forms/plant/builders/getDefaultState';
import { TerrestrialMechTreatment } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import { distinctEntries, minArrayLength } from 'UI/Features/Records/Activity/forms/common/validators';
import TreatmentMechPlantEntry from 'UI/Features/Records/Activity/forms/plant/subtype-component/common/TreatmentMechPlantEntry';

const TreatmentMechPlantTerrestrial = () => {
  return (
    <ArrayField<TerrestrialMechTreatment, 'subtype_data.entries'>
      name={'subtype_data.entries'}
      label="Entries"
      emptyValue={
        (getDefaultFormState(ActivitySubtypes.Treatment_Mechanical_Plant_Terrestrial) as TerrestrialMechTreatment)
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
      renderRow={(index) => <TreatmentMechPlantEntry type="terrestrial" index={index} />}
    />
  );
};
export default TreatmentMechPlantTerrestrial;
