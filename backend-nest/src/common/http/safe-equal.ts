import { timingSafeEqual } from 'node:crypto';

/** 비밀값 비교. 걸린 시간으로 몇 글자가 맞았는지 알 수 없게 한다 */
export const safeEqual = (a: string, b: string): boolean => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};
