// Null check is edge case for when Python returns value. It's otherwise untouched.
const isValidInteger = (v: number | undefined | null) =>
  v === undefined || v === null || Number.isNaN(v) || Number.isInteger(v) || 'Must be a whole number';
export default isValidInteger;
