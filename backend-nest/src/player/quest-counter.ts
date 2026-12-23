import { toServiceDate } from '../common/constant/time-zones.js';
import type { ExpEventRow } from '../db/schema/index.js';
import { ACTIVE_3_DAYS, DOCUMENT_1, HIGH_2, ON_TIME_3, SUBTASK_5, TICKET_5, type Quest } from './quest.js';
import { inWeek, type QuestWeek } from './quest-week.js';

/**
 * 한 주의 퀘스트 현재값을 센다.
 * @param activeEvents 회수되지 않은 이력. 소급분은 여기서 뺀다
 * @param documentCreatedAt 볼 수 있는 문서의 작성 시각
 */
export function countQuest(
  quest: Quest,
  week: QuestWeek,
  activeEvents: readonly ExpEventRow[],
  documentCreatedAt: readonly Date[],
): number {
  const events = activeEvents.filter((event) => !event.backfilled && inWeek(week, event.awardedAt));
  const tickets = events.filter((event) => event.sourceType === 'TICKET');
  const subtasks = events.filter((event) => event.sourceType === 'SUBTASK');

  switch (quest.code) {
    case TICKET_5.code:
      return tickets.length;
    case ACTIVE_3_DAYS.code:
      return new Set([...tickets, ...subtasks].map((event) => toServiceDate(event.awardedAt))).size;
    case HIGH_2.code:
      return tickets.filter((event) => event.priority === 'HIGH' || event.priority === 'URGENT').length;
    case ON_TIME_3.code:
      return [...tickets, ...subtasks].filter((event) => event.onTime).length;
    case SUBTASK_5.code:
      return subtasks.length;
    case DOCUMENT_1.code:
      return documentCreatedAt.filter((createdAt) => inWeek(week, createdAt)).length;
    default:
      return 0;
  }
}
