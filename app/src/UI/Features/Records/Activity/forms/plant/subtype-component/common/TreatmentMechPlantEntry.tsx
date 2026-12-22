import { useMemo } from 'react';
import { useSelector } from 'utils/use_selector';
import { get, useFormContext, useWatch } from 'react-hook-form';
import tooltips from 'UI/Features/Records/Activity/forms/plant/content/tooltips';
import { greaterThan, isValidInteger } from 'UI/Features/Records/Activity/forms/common/validators';
import SingleSelect from 'UI/Features/Records/Activity/forms/common/SingleSelect/SingleSelect';
import NumberInput from 'UI/Features/Records/Activity/forms/common/NumberInput/NumberInput';
import { DisposedMaterialFormat } from 'UI/Features/Records/Activity/forms/enums';
import useFieldPath from 'UI/Features/Records/Activity/forms/plant/hooks/useFieldPath';
import { AquaticMechTreatment, TerrestrialMechTreatment } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import Fieldset from 'UI/Features/Records/Activity/forms/common/Fieldset/Fieldset';

type MechTreatment = TerrestrialMechTreatment | AquaticMechTreatment;

type PropTypes = {
  index: number;
  type: 'aquatic' | 'terrestrial';
};

const TreatmentMechPlantEntry = ({ index, type }: PropTypes) => {
  const {
    register,
    control,
    formState: { errors }
  } = useFormContext<MechTreatment>();
  const { getPath } = useFieldPath<MechTreatment>(`subtype_data.entries.${index}`);

  const codes = useSelector((state) => state.ActivityPage.formCodes);
  const plantCodes = useMemo(() => {
    if (type === 'terrestrial') return codes?.TerrestrialPlantCode;
    else if (type === 'aquatic') return codes?.AquaticPlantCode;
    return [];
  }, [type, codes]);

  const [dm_amount, dm_format] = useWatch({
    control,
    name: [getPath('disposed_material_amount'), getPath('disposed_material_format')]
  });

  const disposedIsRequired = !!dm_amount || !!dm_format;
  return (
    <>
      <SingleSelect
        label={'Invasive Plant'}
        options={plantCodes}
        tooltip={tooltips.plant.invasive_plant}
        rules={{ required: true }}
        required
        name={getPath('invasive_plant')}
        width={'Half'}
      />
      <NumberInput
        error={get(errors, getPath('treated_area_msq'))}
        label={'Treated Area (m2)'}
        required
        width={'Half'}
        {...register(getPath('treated_area_msq'), {
          required: true,
          valueAsNumber: true,
          validate: {
            isValidInteger: (val) => isValidInteger(val),
            min: (val) => greaterThan(val, 0)
          }
        })}
      />
      <SingleSelect
        label={'Mechanical Method'}
        options={codes?.PlantMechanicalTreatmentMethodCode}
        rules={{ required: true }}
        required
        name={getPath('mechanical_method')}
        width={'Half'}
      />
      <SingleSelect
        label={'Disposal Method'}
        options={codes.DisposalMethodCode}
        rules={{ required: true }}
        required
        name={getPath('disposal_method')}
        width={'Half'}
      />
      <Fieldset label={'Disposed Material'}>
        <SingleSelect
          label={'Disposed Material Format'}
          options={DisposedMaterialFormat}
          tooltip={tooltips.plant.disposed_material_format}
          name={getPath('disposed_material_format')}
          width={'Half'}
          rules={{ required: disposedIsRequired }}
          required={disposedIsRequired}
        />
        <NumberInput
          acceptFloats
          label={'Disposed Material Amount'}
          error={get(errors, getPath('disposed_material_amount'))}
          width={'Half'}
          required={disposedIsRequired}
          {...register(getPath('disposed_material_amount'), { valueAsNumber: true, required: disposedIsRequired })}
        />
      </Fieldset>
    </>
  );
};

export default TreatmentMechPlantEntry;
