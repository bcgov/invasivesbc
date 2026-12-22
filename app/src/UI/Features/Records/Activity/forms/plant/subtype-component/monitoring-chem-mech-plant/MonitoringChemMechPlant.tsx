import MonitoringChemMechPlantEntry from './MonitoringChemMechPlantEntry';
import ArrayField from 'UI/Features/Records/Activity/forms/common/ArrayField/ArrayField';
import {
  FormSchema,
  MonitoringChemPlantSchema,
  MonitoringMechPlantSchema
} from 'UI/Features/Records/Activity/forms/plant/interfaces';
import getDefaultFormState from 'UI/Features/Records/Activity/forms/plant/builders/getDefaultState';
import { minArrayLength, noRepeatKey } from 'UI/Features/Records/Activity/forms/common/validators';
import { useFormContext, useWatch } from 'react-hook-form';

const MonitoringChemMechPlant = () => {
  const { control } = useFormContext<FormSchema>();
  const subtype = useWatch({ control, name: 'subtype' });

  return (
    <ArrayField<MonitoringChemPlantSchema | MonitoringMechPlantSchema, 'subtype_data.entries'>
      name={'subtype_data.entries'}
      label={'Monitoring Information'}
      emptyValue={(getDefaultFormState(subtype) as MonitoringChemPlantSchema).subtype_data.entries[0]}
      rules={{
        validate: {
          minLength: (arr) => minArrayLength(arr, 1),
          noDupePlant: (arr) => noRepeatKey(arr, 'invasive_plant', 'Terrestrial Plant'),
          noDupeAquaticPlant: (arr) => noRepeatKey(arr, 'invasive_plant_aquatic', 'Aquatic Invasive Plant')
        }
      }}
      renderRow={(index) => <MonitoringChemMechPlantEntry index={index} />}
    />
  );
};

export default MonitoringChemMechPlant;
