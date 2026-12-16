import { useEffect, useMemo, useState } from 'react';
import { get, useFormContext, useFormState, useWatch } from 'react-hook-form';
import { ActivityStatus, HerbicideApplicationRates } from 'sharedAPI';
import { useSelector } from 'utils/use_selector';
import { ChemTreatment } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import SingleSelect from 'UI/Features/Records/Activity/forms/common/SingleSelect/SingleSelect';
import NumberInput from 'UI/Features/Records/Activity/forms/common/NumberInput/NumberInput';
import { greaterThan } from 'UI/Features/Records/Activity/forms/common/validators';
import { CalculationType } from 'UI/Features/Records/Activity/forms/enums';
import tooltips from 'UI/Features/Records/Activity/forms/plant/content/tooltips';
import CheckboxUI from 'UI/Features/Records/Activity/forms/common/CheckboxUI/CheckboxUI';
import useLocalStorage from 'UI/Features/Records/Activity/forms/plant/hooks/useLocalStorage';
import useFieldPath from 'UI/Features/Records/Activity/forms/plant/hooks/useFieldPath';

type PropTypes = {
  idx?: number;
  type: CalculationType;
};

/** @desc Component Herbicide Entries in a Chemical Treatment Form. */
const HerbicideEntry = ({ idx, type }: PropTypes) => {
  /** @desc Validates the Application Rate against the (if known) Max Product Application Rate for an herbicide */
  const verifyApplicationRate = (val: number) => {
    const maxRate = HerbicideApplicationRates?.[herbicideEntry.name];
    if (!maxRate || !val || val <= maxRate) return true;
    const full = herbicideCodes.find(({ code }) => code === herbicideEntry.name)?.full_name;
    return `Application rate of ${full} exceeds maximum application rate of ${maxRate}L/ha`;
  };

  enum HerbicideType {
    Granular = 'G',
    Liquid = 'L'
  }

  const {
    control,
    getFieldState,
    register,
    setValue,
    trigger,
    subscribe,
    formState: { isDirty, errors, disabled }
  } = useFormContext<ChemTreatment>();

  const { isSubmitSuccessful } = useFormState({ control });
  const { basePath, getPath } = useFieldPath<ChemTreatment>(`subtype_data.treatment_context.herbicide.${idx}`);
  const codes = useSelector((state) => state.ActivityPage.formCodes);
  const herbicideEntry = useWatch({ control, name: basePath });

  const isDraft = useWatch({ control, name: 'form_status' }) === ActivityStatus.DRAFT;
  const isApplicationRateDirty = getFieldState(getPath('application_rate'))?.isDirty;

  const productApplicationRateConsent = useLocalStorage(`applicationRateConsent-${idx}`);
  const [userConfirmedApplicationRate, setUserConfirmedApplicationRate] = useState<boolean>(
    productApplicationRateConsent.getConfirmation()
  );

  // Set Herbicide Codes based on Type
  const herbicideCodes = useMemo(() => {
    if (herbicideEntry.type === HerbicideType.Granular) return codes?.GranularHerbicideCode;
    if (herbicideEntry.type === HerbicideType.Liquid) return codes?.LiquidHerbicideCode;
    return [];
  }, [herbicideEntry?.type, codes]);

  // Check if an Application Value exceeds the Allotted amount.
  const shouldVerifyApplicationRateAccuracy = useMemo(() => {
    if (disabled || (!isApplicationRateDirty && !isDraft)) return false;
    if (!herbicideEntry?.application_rate) return false;

    const maximumApplicationRate = HerbicideApplicationRates?.[herbicideEntry.name];
    const isRateAboveLimit = Boolean(
      maximumApplicationRate && herbicideEntry.application_rate > maximumApplicationRate
    );
    return isRateAboveLimit;
  }, [disabled, herbicideEntry?.application_rate, herbicideEntry.name]);

  const shouldBypassInvalidApplicationRate = useMemo(() => {
    return disabled || (!isApplicationRateDirty && !isDraft);
  }, [disabled, isApplicationRateDirty, isDraft]);

  // Clear Herbicide Codes if selection is no longer valid. (e.g. User changed from Solid -> Liquid)
  useEffect(() => {
    if (!isDirty) return;
    const currentSelectionNoLongerValid =
      herbicideEntry.name && !herbicideCodes.some(({ code }) => code === herbicideEntry.name);
    if (currentSelectionNoLongerValid) {
      setValue(getPath('name'), '', { shouldDirty: true });
    }
  }, [herbicideCodes]);

  useEffect(() => {
    return subscribe({
      name: [getPath('application_rate'), getPath('name'), getPath('code')],
      formState: { values: true },
      callback: ({ type }) => {
        if (type === 'change') {
          setUserConfirmedApplicationRate(false);
          productApplicationRateConsent.remove();
        }
      }
    });
  }, []);

  // Refire Validation if user confirms/denies accuracy of field.
  useEffect(() => {
    if (!isDirty) return;
    trigger(getPath('application_rate'));
  }, [userConfirmedApplicationRate]);

  useEffect(() => {
    if (isSubmitSuccessful) {
      productApplicationRateConsent?.remove();
    }
  }, [isSubmitSuccessful]);
  const units = herbicideEntry?.type === HerbicideType.Granular ? 'g' : 'L';

  return (
    <>
      <SingleSelect
        label={'Herbicide Type'}
        name={getPath('type')}
        required
        tooltip={tooltips.plant.chemical.calculation_fields.herbicide_type}
        options={codes.HerbicideTypeCode}
        rules={{ required: true }}
      />
      <SingleSelect
        label={'Herbicide'}
        name={getPath('name')}
        required
        tooltip={tooltips.plant.chemical.calculation_fields.herbicide}
        noOptionsMessage="Select Herbicide Type First"
        options={herbicideCodes}
        rules={{ required: true, deps: [getPath('application_rate')] }}
      />
      {type === CalculationType.ApplicationRate && (
        <>
          <NumberInput
            label={`Product Application Rate (${units}/ha)`}
            tooltip={tooltips.plant.chemical.calculation_fields.application_rate}
            required
            acceptFloats
            error={get(errors, getPath('application_rate'))}
            {...register(getPath('application_rate'), {
              required: true,
              valueAsNumber: true,
              shouldUnregister: true,
              deps: [getPath('name'), 'subtype_data.treatment_context.delivery_rate'],
              validate: {
                minValue: (val) => greaterThan(val, 0),
                verifyApplicationRate: (val) =>
                  userConfirmedApplicationRate || shouldBypassInvalidApplicationRate || verifyApplicationRate(val)
              }
            })}
          />
          {shouldVerifyApplicationRateAccuracy && (
            <CheckboxUI
              label={`I verify that this application rate was intentionally applied and accurately recorded.`}
              required
              disabled={disabled}
              state={userConfirmedApplicationRate}
              warningConfirmation
              onChange={() => {
                setUserConfirmedApplicationRate((prev) => {
                  prev ? productApplicationRateConsent.remove() : productApplicationRateConsent.confirm();
                  return !prev;
                });
              }}
            />
          )}
        </>
      )}
    </>
  );
};

export default HerbicideEntry;
