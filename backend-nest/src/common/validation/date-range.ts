import { z } from 'zod';
import { isValidIsoDate } from './strict-date.js';

/**
 * 시작일이 종료일보다 늦지 않은지(같은 날은 허용) 객체 단위로 검증한다.
 * 기존 서버의 `@AssertTrue isDateRangeValid()` 와 같이 오류 필드 이름은 `dateRangeValid` 이다.
 * 날짜 형식이 틀린 값은 각 필드의 검증이 이미 거부하므로 여기서는 비교하지 않는다.
 */
export function dateRangeIssue(message: string) {
  return (value: { startDate: string | null; dueDate: string | null }, ctx: z.core.$RefinementCtx) => {
    const { startDate, dueDate } = value;
    if (startDate === null || dueDate === null) return;
    if (!isValidIsoDate(startDate) || !isValidIsoDate(dueDate)) return;
    if (startDate > dueDate) ctx.addIssue({ code: 'custom', path: ['dateRangeValid'], message });
  };
}
