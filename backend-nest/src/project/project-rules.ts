import { InvalidInputException } from '../common/exception/business.exception.js';

export interface Period {
  startDate: string | null;
  dueDate: string | null;
}

/** 시작일이 종료일보다 늦으면 400 (같은 날은 허용) */
export function assertDateRange({ startDate, dueDate }: Period): void {
  if (startDate !== null && dueDate !== null && startDate > dueDate) {
    throw new InvalidInputException('시작일은 종료일보다 이전이어야 합니다');
  }
}

/**
 * 날짜들이 프로젝트 기간 안에 있는지 검증한다. 프로젝트의 시작일/종료일이 없으면 그 경계는 검증하지 않는다.
 * `yyyy-MM-dd` 문자열은 사전순 비교가 곧 날짜순이다.
 */
export function assertWithinProjectPeriod(project: Period, ...dates: Array<string | null>): void {
  for (const date of dates) {
    if (date === null) continue;
    const tooEarly = project.startDate !== null && date < project.startDate;
    const tooLate = project.dueDate !== null && date > project.dueDate;
    if (tooEarly || tooLate) {
      throw new InvalidInputException(
        `마일스톤 기간은 프로젝트 기간(${project.startDate ?? 'null'} ~ ${project.dueDate ?? 'null'}) 안에 있어야 합니다`,
      );
    }
  }
}
