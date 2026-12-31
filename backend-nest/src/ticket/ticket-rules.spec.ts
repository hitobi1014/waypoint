import { describe, expect, it } from 'vitest';
import { BusinessException, InvalidInputException } from '../common/exception/business.exception.js';
import type { TicketRow } from '../db/schema/index.js';
import { assertWithinMilestonePeriod } from '../milestone/milestone-rules.js';
import {
  assertMilestoneInProject,
  assertSubtaskDueDate,
  assertValidParent,
  diffTicket,
  type TicketForm,
} from './ticket-rules.js';

describe('assertSubtaskDueDate', () => {
  it('서브태스크 마감일이 부모보다 늦으면 400 SUBTASK_DUE_DATE_AFTER_PARENT', () => {
    expect(() => assertSubtaskDueDate('2026-01-10', '2026-01-11')).toThrow(BusinessException);
    expect(() => assertSubtaskDueDate('2026-01-10', '2026-01-11')).toThrow(
      '서브태스크의 마감일은 부모 티켓의 마감일(2026-01-10)보다 늦을 수 없습니다',
    );
  });

  it.each([
    ['앞선 날짜', '2026-01-10', '2026-01-09'],
    ['같은 날', '2026-01-10', '2026-01-10'],
    ['부모 마감일 없음', null, '2030-01-01'],
    ['서브태스크 마감일 없음', '2026-01-10', null],
    ['둘 다 없음', null, null],
  ])('통과: %s', (_name, parent, subtask) => {
    expect(() => assertSubtaskDueDate(parent, subtask)).not.toThrow();
  });
});

describe('assertValidParent', () => {
  it('서브태스크는 부모가 될 수 없다 (깊이 1단계)', () => {
    expect(() => assertValidParent({ id: 7, parentTicketId: 3, projectId: 1 }, 1)).toThrow(
      '티켓 ID: 7 는 서브태스크이므로 하위 티켓을 만들 수 없습니다',
    );
  });

  it('프로젝트가 다르면 400', () => {
    expect(() => assertValidParent({ id: 7, parentTicketId: null, projectId: 1 }, 2)).toThrow(InvalidInputException);
    expect(() => assertValidParent({ id: 7, parentTicketId: null, projectId: 1 }, 2)).toThrow(
      '부모 티켓 프로젝트ID(1)와 서브태스크 프로젝트ID(2)가 다릅니다.',
    );
  });

  it('같은 프로젝트의 일반 티켓은 부모가 될 수 있다', () => {
    expect(() => assertValidParent({ id: 7, parentTicketId: null, projectId: 1 }, 1)).not.toThrow();
  });
});

describe('assertMilestoneInProject', () => {
  it('프로젝트가 다르면 400', () => {
    expect(() => assertMilestoneInProject(1, 2)).toThrow('마일스톤 프로젝트ID(1)와 티켓 프로젝트ID(2)가 다릅니다.');
    expect(() => assertMilestoneInProject(2, 2)).not.toThrow();
  });
});

describe('assertWithinMilestonePeriod', () => {
  const milestone = { startDate: '2026-02-01', dueDate: '2026-02-28' };

  it('경계 포함 기간 안이면 통과, 밖이면 400', () => {
    expect(() => assertWithinMilestonePeriod(milestone, '2026-02-01')).not.toThrow();
    expect(() => assertWithinMilestonePeriod(milestone, '2026-02-28')).not.toThrow();
    expect(() => assertWithinMilestonePeriod(milestone, '2026-01-31')).toThrow(
      '티켓 기간은 마일스톤 기간(2026-02-01 ~ 2026-02-28) 안에 있어야 합니다',
    );
    expect(() => assertWithinMilestonePeriod(milestone, '2026-03-01')).toThrow(InvalidInputException);
  });

  it('마일스톤에 없는 경계는 검증하지 않는다', () => {
    expect(() => assertWithinMilestonePeriod({ startDate: null, dueDate: '2026-02-28' }, '1999-01-01')).not.toThrow();
    expect(() => assertWithinMilestonePeriod({ startDate: '2026-02-01', dueDate: null }, '2999-01-01')).not.toThrow();
    expect(() => assertWithinMilestonePeriod({ startDate: null, dueDate: null }, '2026-02-01')).not.toThrow();
  });
});

describe('diffTicket', () => {
  const current = {
    id: 1,
    projectId: 1,
    number: 4,
    milestoneId: 5,
    parentTicketId: null,
    title: '제목',
    description: '설명',
    status: 'TODO',
    priority: 'HIGH',
    dueDate: '2026-01-10',
    estimatedHours: 2.5,
    externalRef: null,
    position: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  } satisfies TicketRow;
  const same: TicketForm = {
    title: '제목',
    description: '설명',
    status: 'TODO',
    priority: 'HIGH',
    milestoneId: 5,
    dueDate: '2026-01-10',
    estimatedHours: 2.5,
    externalRef: null,
  };

  it('바뀐 것이 없으면 빈 객체 (UPDATE 도 수정 시각 갱신도 없다)', () => {
    expect(diffTicket(current, same, null)).toEqual({});
    expect(diffTicket(current, same, 9)).toEqual({}); // 상태가 같으면 위치도 바꾸지 않는다
  });

  it('바뀐 컬럼만 담는다', () => {
    expect(diffTicket(current, { ...same, title: '새제목', dueDate: null }, null)).toEqual({
      title: '새제목',
      dueDate: null,
    });
  });

  it('상태가 바뀌면 새 컬럼 맨 끝 위치를 함께 담고, 서브태스크(null)는 위치를 유지한다', () => {
    expect(diffTicket(current, { ...same, status: 'DONE' }, 0)).toEqual({ status: 'DONE', position: 0 });
    expect(diffTicket(current, { ...same, status: 'DONE' }, null)).toEqual({ status: 'DONE' });
  });

  it('값을 null 로 지우는 것도 변경이다', () => {
    expect(diffTicket(current, { ...same, milestoneId: null, description: null, estimatedHours: null }, null)).toEqual({
      milestoneId: null,
      description: null,
      estimatedHours: null,
    });
  });
});
