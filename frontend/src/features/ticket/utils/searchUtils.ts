import { canBeChoseong, getChoseong } from 'es-hangul';

export const matchesKoreanSearch = (text: string, query: string) => {
  const q = query.trim().toLowerCase();
  if (text.toLowerCase().includes(q)) return true;
  return (
    Array.from(q).every((c) => canBeChoseong(c)) &&
    getChoseong(text).includes(q)
  );
};
