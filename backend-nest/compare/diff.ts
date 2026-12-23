export interface Difference {
  path: string;
  kotlin: unknown;
  nest: unknown;
}

/** 두 JSON 값을 구조적으로 비교해 다른 경로를 모두 돌려준다. 배열은 순서까지 같아야 한다 */
export function diff(kotlin: unknown, nest: unknown, path = '$'): Difference[] {
  if (Array.isArray(kotlin) && Array.isArray(nest)) {
    const out: Difference[] = [];
    if (kotlin.length !== nest.length) out.push({ path: `${path}.length`, kotlin: kotlin.length, nest: nest.length });
    for (let i = 0; i < Math.min(kotlin.length, nest.length); i++)
      out.push(...diff(kotlin[i], nest[i], `${path}[${i}]`));
    return out;
  }
  if (isObject(kotlin) && isObject(nest)) {
    const keys = [...new Set([...Object.keys(kotlin), ...Object.keys(nest)])].sort();
    return keys.flatMap((key) => diff(kotlin[key], nest[key], `${path}.${key}`));
  }
  return Object.is(kotlin, nest) ? [] : [{ path, kotlin, nest }];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
