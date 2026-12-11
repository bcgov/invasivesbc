export const PAC_NUMBER_MAX_LENGTH = 16;
const PAC_NUMBER_REGEX = /^(None|[0-9]*)$/;

/**
 * PAC numbers are license numbers: digit strings that may carry leading zeros.
 * Historical records may hold "" or the literal "None", which remain valid so they can still be edited.
 */
const isValidPacNumber = (v: string | undefined | null) => {
  if (v === undefined || v === null) return true;
  if (v.length > PAC_NUMBER_MAX_LENGTH) return `Must be at most ${PAC_NUMBER_MAX_LENGTH} characters`;
  return PAC_NUMBER_REGEX.test(v) || 'Must contain digits only';
};

export const trimPacNumber = (v: unknown) => (v === undefined || v === null ? v : String(v).trim());

export default isValidPacNumber;
