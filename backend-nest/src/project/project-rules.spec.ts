import { describe, expect, it } from 'vitest';
import { InvalidInputException } from '../common/exception/business.exception.js';
import { assertDateRange, assertWithinProjectPeriod } from './project-rules.js';

describe('assertDateRange', () => {
  it('시작일이 종료일보다 늦으면 400', () => {
    expect(() => assertDateRange({ startDate: '2026-02-01', dueDate: '2026-01-31' })).toThrow(InvalidInputException);
    expect(() => assertDateRange({ startDate: '2026-02-01', dueDate: '2026-01-31' })).toThrow(
      '시작일은 종료일보다 이전이어야 합니다',
    );
  });

  it.each([
    ['앞선 날짜', '2026-01-01', '2026-01-31'],
    ['같은 날', '2026-01-01', '2026-01-01'],
    ['시작일만', '2026-01-01', null],
    ['종료일만', null, '2026-01-01'],
    ['둘 다 없음', null, null],
  ])('통과: %s', (_name, startDate, dueDate) => {
    expect(() => assertDateRange({ startDate, dueDate })).not.toThrow();
  });
});

describe('assertWithinProjectPeriod', () => {
  const project = { startDate: '2026-02-01', dueDate: '2026-02-28' };

  it('경계 포함 기간 안이면 통과', () => {
    expect(() => assertWithinProjectPeriod(project, '2026-02-01', '2026-02-28')).not.toThrow();
  });

  it('시작일이 프로젝트 시작 전이면 400', () => {
    expect(() => assertWithinProjectPeriod(project, '2026-01-31', null)).toThrow(
      '마일스톤 기간은 프로젝트 기간(2026-02-01 ~ 2026-02-28) 안에 있어야 합니다',
    );
  });

  it('종료일이 프로젝트 종료 뒤면 400', () => {
    expect(() => assertWithinProjectPeriod(project, null, '2026-03-01')).toThrow(InvalidInputException);
  });

  it('프로젝트에 없는 경계는 검증하지 않는다', () => {
    expect(() => assertWithinProjectPeriod({ startDate: null, dueDate: '2026-02-28' }, '1999-01-01')).not.toThrow();
    expect(() => assertWithinProjectPeriod({ startDate: '2026-02-01', dueDate: null }, '2999-01-01')).not.toThrow();
    expect(() =>
      assertWithinProjectPeriod({ startDate: null, dueDate: null }, '1999-01-01', '2999-01-01'),
    ).not.toThrow();
  });

  it('프로젝트 날짜가 없으면 메시지에 null 이 찍힌다 (기존 서버와 같다)', () => {
    expect(() => assertWithinProjectPeriod({ startDate: null, dueDate: '2026-02-28' }, '2026-03-01')).toThrow(
      '마일스톤 기간은 프로젝트 기간(null ~ 2026-02-28) 안에 있어야 합니다',
    );
  });
});
