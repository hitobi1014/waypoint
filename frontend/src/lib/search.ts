const CHOSEONG = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const CHOSEONG_INTERVAL = 588; // 21(중성) * 28(종성)

const isChoseongOnly = (value: string) => /^[ㄱ-ㅎ]+$/.test(value);

// 완성형 한글은 초성으로, 그 외 문자는 그대로 변환
const toChoseong = (text: string) =>
  Array.from(text)
    .map((char) => {
      const code = char.charCodeAt(0);
      if (code < HANGUL_START || code > HANGUL_END) return char;
      return CHOSEONG[Math.floor((code - HANGUL_START) / CHOSEONG_INTERVAL)];
    })
    .join('');

// 대소문자 무시 부분 일치 + 검색어가 전부 초성이면 초성 검색 (예: ㅂㄱ → 버그)
export const matchesQuery = (text: string, query: string) => {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return true;

  const target = text.toLowerCase();
  if (target.includes(keyword)) return true;

  return isChoseongOnly(keyword) && toChoseong(target).includes(keyword);
};
