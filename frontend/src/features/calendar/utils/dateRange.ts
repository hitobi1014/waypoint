import { format, subDays } from 'date-fns';

const API_DATE_FORMAT = 'yyyy-MM-dd';
export const toApiRange = (start: Date, end: Date) => ({
  dueDateFrom: format(start, API_DATE_FORMAT),
  dueDateTo: format(subDays(end, 1), API_DATE_FORMAT), // end는 미포함 -> 하루 빼기
});
