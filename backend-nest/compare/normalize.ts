/**
 * 두 서버의 응답에서 "의도된 차이"를 지운다. 여기 없는 차이는 전부 차이로 보고된다.
 *
 *  R1  최상위 `timestamp`: 응답을 만든 시각이라 항상 다르다 → 키를 지운다
 *  R2  값이 null 인 키: Nest 는 null 을 JSON 에서 빼고 Kotlin 은 설정에 따라 다르다 → 키를 지운다
 *  R3  ISO 시각 문자열: Nest 는 밀리초(`.000Z`), Kotlin 은 마이크로초까지 낼 수 있다 → 초 단위로 줄이고 UTC 로 맞춘다
 *  R4  R3 이후 지금(±60초)에 가까운 시각: 두 서버가 서로 다른 순간에 처리하므로 `<now>` 로 바꾼다
 */
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const NOW_WINDOW_MS = 60_000;

export const NORMALIZATION_RULES = [
  'R1 최상위 timestamp 키 제거',
  'R2 null 값 키 제거',
  'R3 ISO 시각을 초 단위 UTC 로 통일',
  'R4 현재 시각 ±60초 이내의 시각은 <now>',
] as const;

export function normalize(value: unknown, top = true): unknown {
  if (Array.isArray(value)) return value.map((item) => normalize(item, false));
  if (typeof value === 'string' && ISO_INSTANT.test(value)) {
    const ms = Date.parse(value);
    if (Number.isNaN(ms)) return value;
    if (Math.abs(ms - Date.now()) <= NOW_WINDOW_MS) return '<now>';
    return new Date(Math.floor(ms / 1000) * 1000).toISOString().replace('.000Z', 'Z');
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([key, item]) => item !== null && !(top && key === 'timestamp'))
      .map(([key, item]) => [key, normalize(item, false)] as const);
    return Object.fromEntries(entries);
  }
  return value;
}
