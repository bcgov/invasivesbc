const isValidInteger = (v: number | undefined | null) =>
  v === undefined || Number.isNaN(v) || Number.isInteger(v) || 'Must be a whole number';

export default isValidInteger;
