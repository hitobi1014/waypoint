import { toServiceDate } from '../common/constant/time-zones.js';
import type { ExpEventRow, UserQuestRow } from '../db/schema/index.js';
import { weekEnd, weekOfInstant, type QuestWeek } from './quest-week.js';

export interface WeekRecord {
  weekStart: string;
  weekEnd: string;
  completedTicketCount: number;
  earnedExp: number;
  activeDays: number;
  completedQuestCount: number;
}

/**
 * 주별 기록. 소급분은 세지 않고, 기록이 없는 주도 0으로 채운다.
 * @param weeks 최신 주부터
 * @param quests `weeks` 범위의 퀘스트 달성 기록
 */
export function buildWeeklyRecords(
  weeks: readonly QuestWeek[],
  activeEvents: readonly ExpEventRow[],
  quests: readonly UserQuestRow[],
): WeekRecord[] {
  const questWeekById = new Map(quests.map((quest) => [quest.id, quest.weekStart]));
  // 퀘스트 EXP 는 지급 시각이 아니라 그 퀘스트의 주에 더한다 (지난주 퀘스트를 이번 주에 받을 수 있다)
  const eventsByWeek = new Map<string, ExpEventRow[]>();
  for (const event of activeEvents) {
    if (event.backfilled) continue;
    const week =
      event.sourceType === 'QUEST' ? questWeekById.get(event.sourceId) : weekOfInstant(event.awardedAt).start;
    if (week === undefined) continue;
    eventsByWeek.set(week, [...(eventsByWeek.get(week) ?? []), event]);
  }
  const questCountByWeek = new Map<string, number>();
  for (const quest of quests) questCountByWeek.set(quest.weekStart, (questCountByWeek.get(quest.weekStart) ?? 0) + 1);

  return weeks.map((week) => {
    const events = eventsByWeek.get(week.start) ?? [];
    const completions = events.filter((event) => event.sourceType === 'TICKET' || event.sourceType === 'SUBTASK');
    return {
      weekStart: week.start,
      weekEnd: weekEnd(week),
      completedTicketCount: completions.filter((event) => event.sourceType === 'TICKET').length,
      earnedExp: events.reduce((sum, event) => sum + event.amount, 0),
      activeDays: new Set(completions.map((event) => toServiceDate(event.awardedAt))).size,
      completedQuestCount: questCountByWeek.get(week.start) ?? 0,
    };
  });
}
