import { BusinessException, InvalidInputException } from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import type { TicketPriority, TicketRow, TicketStatus } from '../db/schema/index.js';

/** 서브태스크 마감일이 부모 마감일보다 늦지 않은지 검증한다. 어느 한쪽이 없으면 비교할 수 없으므로 통과하고, 같은 날은 허용한다 */
export function assertSubtaskDueDate(parentDueDate: string | null, subtaskDueDate: string | null): void {
  if (parentDueDate !== null && subtaskDueDate !== null && subtaskDueDate > parentDueDate) {
    throw new BusinessException(ErrorCode.SUBTASK_DUE_DATE_AFTER_PARENT, {
      customMessage: `서브태스크의 마감일은 부모 티켓의 마감일(${parentDueDate})보다 늦을 수 없습니다`,
    });
  }
}

/** 서브태스크의 부모로 쓸 수 있는 티켓인지 검증한다: 깊이는 1단계까지, 같은 프로젝트여야 한다 */
export function assertValidParent(
  parent: Pick<TicketRow, 'id' | 'parentTicketId' | 'projectId'>,
  projectId: number,
): void {
  if (parent.parentTicketId !== null) {
    throw new BusinessException(ErrorCode.SUBTASK_DEPTH_EXCEEDED, {
      customMessage: `티켓 ID: ${parent.id} 는 서브태스크이므로 하위 티켓을 만들 수 없습니다`,
    });
  }
  if (parent.projectId !== projectId) {
    throw new InvalidInputException(
      `부모 티켓 프로젝트ID(${parent.projectId})와 서브태스크 프로젝트ID(${projectId})가 다릅니다.`,
    );
  }
}

/** 마일스톤이 티켓과 같은 프로젝트에 속하는지 검증한다 */
export function assertMilestoneInProject(milestoneProjectId: number, ticketProjectId: number): void {
  if (milestoneProjectId !== ticketProjectId) {
    throw new InvalidInputException(
      `마일스톤 프로젝트ID(${milestoneProjectId})와 티켓 프로젝트ID(${ticketProjectId})가 다릅니다.`,
    );
  }
}

/** 수정 요청이 바꿀 수 있는 티켓 값 (폼 전체) */
export interface TicketForm {
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  milestoneId: number | null;
  dueDate: string | null;
  estimatedHours: number | null;
  externalRef: string | null;
}

export type TicketChanges = Partial<TicketForm & { position: number }>;

/**
 * 현재 값과 다른 컬럼만 골라낸다 (Hibernate `@DynamicUpdate` 대응).
 * 바뀐 컬럼만 UPDATE 해야 같은 티켓을 동시에 바꾼 다른 요청(예: 상태 변경)의 결과를 옛 값으로 덮어쓰지 않고,
 * 아무것도 바뀌지 않았다면 UPDATE 도, `updated_at` 갱신도 일어나지 않는다.
 *
 * @param nextPosition 상태가 바뀔 때 새 칸반 컬럼의 맨 끝 위치. 서브태스크는 칸반 컬럼이 없어 null 로 넘겨 위치를 유지한다.
 */
export function diffTicket(current: TicketRow, next: TicketForm, nextPosition: number | null): TicketChanges {
  const changes: TicketChanges = {};
  const keys = [
    'title',
    'description',
    'status',
    'priority',
    'milestoneId',
    'dueDate',
    'estimatedHours',
    'externalRef',
  ] as const;
  for (const key of keys) {
    if (current[key] !== next[key]) (changes as Record<string, unknown>)[key] = next[key];
  }
  if (changes.status !== undefined && nextPosition !== null) changes.position = nextPosition;
  return changes;
}

export const isEmptyChanges = (changes: object): boolean => Object.keys(changes).length === 0;
