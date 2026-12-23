import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import { toServiceDate } from '../common/constant/time-zones.js';
import type { ExpEventRow, PlayerProfileRow, UserAchievementRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { DocumentRepository } from '../document/document.repository.js';
import { ProjectRepository } from '../project/project.repository.js';
import { ACHIEVEMENTS, type AchievementMetric } from './achievement.js';
import { ExpEventRepository } from './exp-event.repository.js';
import { ExpService } from './exp.service.js';
import { progressOf } from './level-policy.js';
import { PlayerProfileRepository } from './player-profile.repository.js';
import { buildRecord, type PlayerRecord } from './player-record.js';
import { UserAchievementRepository } from './user-achievement.repository.js';

export interface AchievementState {
  /** 획득순 */
  earned: UserAchievementRow[];
  record: PlayerRecord;
  /** 계산에 쓴 회수되지 않은 이력 */
  activeEvents: ExpEventRow[];
}

export interface Judgement {
  state: AchievementState;
  /** 판정으로 바뀐 프로필 (확인한 레벨, 첫 판정 시각) */
  profile: PlayerProfileRow;
  /** 판정 전에 미획득이던 업적의 기준별 현재값 */
  currentValues: Map<AchievementMetric, number>;
}

/**
 * 업적 판정과 지급.
 *
 * 호출자가 계정(`users` 행)을 잠근 트랜잭션 안에서만 부른다. 그래야 동시 조회가 같은 업적을 두 번 지급하지 않는다.
 * 잠금이 풀려도 `(user_id, code)` 유니크와 `ON CONFLICT DO NOTHING` 이 보상 중복을 막는다.
 */
@Injectable()
export class AchievementService {
  constructor(
    private readonly achievements: UserAchievementRepository,
    private readonly events: ExpEventRepository,
    private readonly profiles: PlayerProfileRepository,
    private readonly projects: ProjectRepository,
    private readonly documents: DocumentRepository,
    private readonly exp: ExpService,
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
  ) {}

  /** 판정 없이 현재 상태만 읽는다 */
  async load(userId: number): Promise<AchievementState> {
    const activeEvents = await this.events.findActiveByUserId(userId);
    return {
      earned: await this.achievements.findByUserId(userId),
      record: buildRecord(activeEvents, this.today()),
      activeEvents,
    };
  }

  /** 새로 달성한 업적을 저장하고 보상을 준다. 계정의 첫 판정에서는 알림 없이 지급한다 */
  async judge(profile: PlayerProfileRow): Promise<Judgement> {
    this.transactions.requireActive();
    const userId = profile.userId;
    const today = this.today();
    const earned = await this.achievements.findByUserId(userId);
    const events = await this.events.findActiveByUserId(userId);
    const before = buildRecord(events, today);

    // 미획득 업적에 필요한 값만 센다 (프로젝트, 문서는 다 받았으면 조회하지 않는다)
    const earnedCodes = new Set(earned.map((row) => row.code));
    const unearned = ACHIEVEMENTS.filter((achievement) => !earnedCodes.has(achievement.code));
    const currentValues = new Map<AchievementMetric, number>();
    for (const metric of new Set(unearned.map((achievement) => achievement.metric))) {
      currentValues.set(metric, await this.valueOf(metric, before));
    }

    const first = profile.achievementsJudgedAt === null;
    const now = this.clock.now();
    for (const achievement of unearned) {
      if (currentValues.get(achievement.metric)! < achievement.target) continue;

      const saved = await this.achievements.insertIfAbsent({
        userId,
        code: achievement.code,
        earnedAt: now,
        seenAt: first ? now : null,
      });
      if (!saved) continue; // 이미 지급되었다
      earned.push(saved);
      if (achievement.reward.type === 'EXP') {
        const event = await this.exp.grantAchievement(
          userId,
          saved.id,
          achievement.displayName,
          achievement.reward.amount,
          first,
        );
        if (event) events.push(event);
      }
    }

    const after = buildRecord(events, today);
    let judged = profile;
    if (first) {
      // 안 본 레벨업이 없었다면 보상 EXP 로 오른 레벨도 확인한 것으로 둔다.
      // 이미 있었다면 그대로 두어 알림이 사라지지 않게 한다.
      const seenLevel =
        profile.seenLevel >= progressOf(before.totalExp).level
          ? Math.max(profile.seenLevel, progressOf(after.totalExp).level)
          : profile.seenLevel;
      judged = { ...profile, seenLevel, achievementsJudgedAt: now };
      await this.profiles.update(userId, { seenLevel, achievementsJudgedAt: now });
    }
    return { state: { earned, record: after, activeEvents: events }, profile: judged, currentValues };
  }

  private async valueOf(metric: AchievementMetric, record: PlayerRecord): Promise<number> {
    switch (metric) {
      case 'TICKET':
        return record.ticketCount;
      case 'STREAK':
        return record.streak.longest;
      case 'MILESTONE':
        return record.milestoneCount;
      case 'ON_TIME':
        return record.onTimeCount;
      case 'URGENT':
        return record.urgentCount;
      case 'WEEKEND':
        return record.weekendCount;
      case 'NIGHT':
        return record.nightCount;
      // 프로젝트와 문서에는 소유자가 없어 모든 계정에 전체 개수를 적용한다
      case 'PROJECT':
        return this.projects.countActiveByStatus('COMPLETED');
      case 'DOCUMENT':
        return this.documents.countInActiveProjects();
    }
  }

  private today(): string {
    return toServiceDate(this.clock.now());
  }
}
