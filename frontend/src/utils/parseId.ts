export const parseId = (value: string | undefined): number | undefined => {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : undefined;
};
