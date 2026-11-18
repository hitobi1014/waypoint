import { canBeChoseong, getChoseong } from 'es-hangul';

export const matchesKoreanSearch = (text: string, query: string) => {
  const q = query.trim().toLowerCase();
  if (text.toLowerCase().includes(q)) return true;
  return (
    Array.from(q).every((c) => canBeChoseong(c)) &&
    getChoseong(text).includes(q)
  );
};

// 검색어가 전부 초성(ㄱ-ㅎ)인지: 초성 검색어로는 라벨 이름을 만들지 않게 구분할 때 쓴다
export const isChoseongQuery = (query: string) => {
  const q = query.trim();
  return q !== '' && Array.from(q).every((c) => canBeChoseong(c));
};
