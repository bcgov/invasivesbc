import { useFormContext, useWatch } from 'react-hook-form';
import { useMemo } from 'react';
import tooltips from '../content/tooltips';
import { FormSchema } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import { useSelector } from 'utils/use_selector';
import MultiSelect from 'UI/Features/Records/Activity/forms/common/MultiSelect/MultiSelect';
import { Width } from 'UI/Features/Records/Activity/forms/common/utils';
import { minArrayLength } from 'UI/Features/Records/Activity/forms/common/validators';
import { Role } from 'constants/roles';

type PropTypes = {
  width?: Width;
};
/**
 * @desc High order component to control the available Agencies based on the user and form state.
 */
const FundingAgency = ({ width = Width.Full }: PropTypes) => {
  const NOT_REQUIRED = 'NRQ';
  const agencyCodes = useSelector((state) => state.ActivityPage.formCodes?.FundingAgencyCode) ?? [];
  const userAgencies = useSelector((state) => state.Auth?.extendedInfo?.funding_agencies)?.split?.(',');
  const username = useSelector((state) => state.Auth?.username);
  const userIsAdmin = useSelector((state) => state.Auth?.roles.some((r) => r.role_name === Role.MASTER_ADMINISTRATOR));

  const {
    control,
    formState: { disabled }
  } = useFormContext<FormSchema>();
  const createdBy = useWatch({ control, name: 'created_by' });

  const optionsAvailableToUser = useMemo(() => {
    if (createdBy !== username || userIsAdmin || disabled) return agencyCodes;
    return agencyCodes.filter(({ code }) => userAgencies?.includes(code as string) || code === NOT_REQUIRED);
  }, [agencyCodes, userAgencies, createdBy, username, userIsAdmin, disabled]);

  return (
    <MultiSelect
      label="Funding Agencies"
      name={'funding_agencies'}
      valueKey={'invasive_species_agency_code'}
      tooltip={tooltips.basic.funding_agencies}
      options={optionsAvailableToUser}
      required
      width={width}
      rules={{ validate: (v) => minArrayLength(v, 1), required: true }}
    />
  );
};

export default FundingAgency;
