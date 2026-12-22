import { InvalidInputException } from '../common/exception/business.exception.js';

export interface MilestonePeriod {
  startDate: string | null;
  dueDate: string | null;
}

/** 티켓 마감일이 마일스톤 기간 안에 있는지 검증한다. 마일스톤의 시작일/종료일이 없으면 그 경계는 검증하지 않는다 */
export function assertWithinMilestonePeriod(milestone: MilestonePeriod, date: string): void {
  const tooEarly = milestone.startDate !== null && date < milestone.startDate;
  const tooLate = milestone.dueDate !== null && date > milestone.dueDate;
  if (tooEarly || tooLate) {
    throw new InvalidInputException(
      `티켓 기간은 마일스톤 기간(${milestone.startDate ?? 'null'} ~ ${milestone.dueDate ?? 'null'}) 안에 있어야 합니다`,
    );
  }
}
