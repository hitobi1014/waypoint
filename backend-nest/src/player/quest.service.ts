import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import type { ExpEventRow, UserQuestRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { DocumentRepository } from '../document/document.repository.js';
import { ExpService } from './exp.service.js';
import { FeatureLaunchRepository, WEEKLY_QUEST_FEATURE } from './feature-launch.repository.js';
import { DOCUMENT_1, type Quest } from './quest.js';
import { countQuest } from './quest-counter.js';
import { previousWeek, questsOf, weekFrom, weekOfInstant, type QuestWeek } from './quest-week.js';
import { UserQuestRepository } from './user-quest.repository.js';

export interface QuestJudgement {
  week: QuestWeek;
  /** 지난주 이후의 달성 기록과 안 본 기록 (달성순) */
  quests: UserQuestRow[];
  /** 이번 주 미달성이던 퀘스트의 현재값 (퀘스트 code 기준) */
  currentValues: Map<string, number>;
  /** 이번 판정에서 지급한 EXP 이력 */
  grantedEvents: ExpEventRow[];
}

/**
 * 주간 퀘스트 판정과 지급.
 *
 * 호출자가 계정(`users` 행)을 잠근 트랜잭션 안에서만 부른다. 그래야 동시 조회가 같은 퀘스트를 두 번 지급하지 않는다.
 * 잠금이 풀려도 `(user_id, week_start, code)` 유니크와 `ON CONFLICT DO NOTHING` 이 보상 중복을 막는다.
 */
@Injectable()
export class QuestService {
  constructor(
    private readonly userQuests: UserQuestRepository,
    private readonly launches: FeatureLaunchRepository,
    private readonly documents: DocumentRepository,
    private readonly exp: ExpService,
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
  ) {}

  /** 판정 없이 읽는다. 안 본 알림이 들어 있다 */
  load(userId: number): Promise<UserQuestRow[]> {
    return this.userQuests.findRecentOrUnseen(userId, previousWeek(weekOfInstant(this.clock.now())).start);
  }

  /**
   * 지난주와 이번 주를 판정한다. 출시한 주보다 앞선 주는 지급하지 않는다.
   * @param activeEvents 이 계정의 회수되지 않은 이력
   */
  async judge(userId: number, activeEvents: readonly ExpEventRow[]): Promise<QuestJudgement> {
    this.transactions.requireActive();
    const now = this.clock.now();
    const thisWeek = weekOfInstant(now);
    const quests = await this.load(userId);
    // 출시 기록이 없으면 지급하지 않는다
    const launchedAt = await this.launches.findLaunchedAt(WEEKLY_QUEST_FEATURE);
    const firstWeek = launchedAt === undefined ? undefined : weekOfInstant(launchedAt);
    const payable = (week: QuestWeek) => firstWeek !== undefined && week.start >= firstWeek.start;

    const done = new Set(quests.map((quest) => `${quest.weekStart}|${quest.code}`));
    const candidates: Array<{ week: QuestWeek; quest: Quest }> = [previousWeek(thisWeek), thisWeek]
      // 이번 주는 지급 대상이 아니어도 진행률을 보여줘야 한다
      .filter((week) => week.start === thisWeek.start || payable(week))
      .flatMap((week) =>
        questsOf(week)
          .filter((quest) => !done.has(`${week.start}|${quest.code}`))
          .map((quest) => ({ week, quest })),
      );

    // 문서 퀘스트가 남아 있을 때만 문서를 조회한다
    const documentWeeks = candidates
      .filter(({ quest }) => quest.code === DOCUMENT_1.code)
      .map(({ week }) => week.start);
    const documentCreatedAt =
      documentWeeks.length === 0
        ? []
        : await this.documents.findCreatedTimesInActiveProjects(weekFrom({ start: documentWeeks.sort()[0] }));

    const currentValues = new Map<string, number>();
    const grantedEvents: ExpEventRow[] = [];
    for (const { week, quest } of candidates) {
      const value = countQuest(quest, week, activeEvents, documentCreatedAt);
      if (week.start === thisWeek.start) currentValues.set(quest.code, value);
      if (value < quest.target || !payable(week)) continue;

      const saved = await this.userQuests.insertIfAbsent({
        userId,
        weekStart: week.start,
        code: quest.code,
        completedAt: now,
      });
      if (!saved) continue; // 이미 지급되었다
      quests.push(saved);
      const event = await this.exp.grantQuest(userId, saved.id, quest.displayName, quest.rewardExp);
      if (event) grantedEvents.push(event);
    }
    return { week: thisWeek, quests, currentValues, grantedEvents };
  }
}
