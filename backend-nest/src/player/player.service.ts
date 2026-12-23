import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import { toServiceDate } from '../common/constant/time-zones.js';
import { InvalidInputException, UnauthorizedException } from '../common/exception/business.exception.js';
import type { PlayerProfileRow } from '../db/schema/index.js';
import { ACHIEVEMENTS, findAchievement, ITEMS, type ItemCode, type ItemSlot } from './achievement.js';
import { AchievementService, type AchievementState } from './achievement.service.js';
import { UserAchievementRepository } from './user-achievement.repository.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { UserRepository } from '../auth/user.repository.js';
import { toAchievementResponse, type AchievementResponse } from './dto/achievement.response.js';
import {
  toExpEventResponse,
  type ActivityDayResponse,
  type ExpEventResponse,
  type PlayerStatsResponse,
} from './dto/player.response.js';
import type { UpdateEquipmentRequest, UpdatePlayerSettingsRequest } from './dto/player.schema.js';
import { ExpEventRepository } from './exp-event.repository.js';
import { progressOf } from './level-policy.js';
import { PlayerProfileRepository } from './player-profile.repository.js';
import { addDays, dayOfWeek } from './streak-calculator.js';

/** 게임화 조회와 설정. 모든 값은 인자로 받은 계정의 데이터에서만 계산한다 */
@Injectable()
export class PlayerService {
  constructor(
    private readonly events: ExpEventRepository,
    private readonly profiles: PlayerProfileRepository,
    private readonly users: UserRepository,
    private readonly achievements: AchievementService,
    private readonly userAchievements: UserAchievementRepository,
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
  ) {}

  /** 새로 달성한 업적을 판정한 뒤의 값으로 응답한다 (조회지만 저장이 일어난다) */
  getStats(userId: number): Promise<PlayerStatsResponse> {
    return this.transactions.run(async () => {
      const { state, profile } = await this.achievements.judge(await this.lockProfile(userId));
      return this.toStats(profile, state);
    });
  }

  /** 도감. 선언 순서대로 응답한다 */
  getAchievements(userId: number): Promise<AchievementResponse[]> {
    return this.transactions.run(async () => {
      const { state, currentValues } = await this.achievements.judge(await this.lockProfile(userId));
      const earnedAt = new Map(state.earned.map((row) => [row.code, row.earnedAt]));
      return ACHIEVEMENTS.map((achievement) =>
        toAchievementResponse(
          achievement,
          earnedAt.get(achievement.code) ?? null,
          currentValues.get(achievement.metric) ?? 0,
        ),
      );
    });
  }

  /** 착용 전체를 교체한다. null 은 해제 */
  updateEquipment(userId: number, request: UpdateEquipmentRequest): Promise<PlayerStatsResponse> {
    return this.transactions.run(async () => {
      const profile = await this.lockProfile(userId);
      const state = await this.achievements.load(userId);
      const earned = state.earned.flatMap((row) => findAchievement(row.code) ?? []);

      if (request.titleCode !== null) {
        const code = request.titleCode;
        if (!earned.some((a) => a.code === code && a.reward.type === 'TITLE')) {
          throw new InvalidInputException(`획득하지 않은 칭호입니다: ${code}`);
        }
      }
      const ownedItems = new Set(earned.flatMap((a) => (a.reward.type === 'ITEM' ? [a.reward.itemCode] : [])));
      const validated = (item: ItemCode | null, slot: ItemSlot): ItemCode | null => {
        if (item === null) return null;
        if (ITEMS[item].slot !== slot) {
          throw new InvalidInputException(`${ITEMS[item].displayName}은(는) 착용할 수 없는 부위입니다`);
        }
        if (!ownedItems.has(item)) throw new InvalidInputException(`획득하지 않은 아이템입니다: ${item}`);
        return item;
      };
      const changes = {
        titleCode: request.titleCode,
        headItem: validated(request.head, 'HEAD'),
        faceItem: validated(request.face, 'FACE'),
        handItem: validated(request.hand, 'HAND'),
      };
      await this.profiles.update(userId, changes);
      return this.toStats({ ...profile, ...changes }, state);
    });
  }

  /** 이미 확인했거나 획득하지 않은 code 는 무시한다 */
  acknowledgeAchievements(userId: number, codes: readonly string[]): Promise<void> {
    return this.transactions.run(async () => {
      await this.lockProfile(userId);
      await this.userAchievements.markSeen(userId, codes, this.clock.now());
    });
  }

  /**
   * 날짜별 완료 수 (활동 잔디)
   * @param weeks 오늘이 속한 주를 포함한 주 수 (주의 시작은 월요일)
   */
  getActivity(userId: number, weeks: number): Promise<ActivityDayResponse[]> {
    return this.transactions.run(
      async () => {
        const today = toServiceDate(this.clock.now());
        const monday = addDays(today, -((dayOfWeek(today) + 6) % 7));
        const firstDay = addDays(monday, -(weeks - 1) * 7);
        // 서울은 일광절약시간이 없어 고정 오프셋으로 자정을 만든다
        const from = new Date(`${firstDay}T00:00:00+09:00`);

        const counts = new Map<string, number>();
        for (const awardedAt of await this.events.findCompletionTimes(userId, from)) {
          const date = toServiceDate(awardedAt);
          counts.set(date, (counts.get(date) ?? 0) + 1);
        }
        return [...counts].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, count]) => ({ date, count }));
      },
      { readOnly: true },
    );
  }

  getExpEvents(userId: number, limit: number): Promise<ExpEventResponse[]> {
    return this.transactions.run(async () => (await this.events.findRecent(userId, limit)).map(toExpEventResponse), {
      readOnly: true,
    });
  }

  /**
   * 레벨업 알림 확인.
   * 이미 본 레벨 이하는 변화 없이 성공한다 (회수로 현재 레벨이 내려간 뒤의 재요청 포함).
   */
  acknowledgeLevelUp(userId: number, level: number): Promise<void> {
    return this.transactions.run(async () => {
      const profile = await this.lockProfile(userId);
      if (level <= profile.seenLevel) return;

      const currentLevel = progressOf(await this.events.sumActiveExp(userId)).level;
      if (level > currentLevel) {
        throw new InvalidInputException(`현재 레벨(${currentLevel})보다 높은 레벨은 확인 처리할 수 없습니다`);
      }
      await this.profiles.update(userId, { seenLevel: level });
    });
  }

  /** 요청에 있는 항목만 바꾼다 */
  updateSettings(userId: number, request: UpdatePlayerSettingsRequest): Promise<PlayerStatsResponse> {
    return this.transactions.run(async () => {
      const profile = await this.lockProfile(userId);
      const changes = {
        ...(request.mascotName === undefined ? {} : { mascotName: request.mascotName }),
        ...(request.effectsEnabled === undefined ? {} : { effectsEnabled: request.effectsEnabled }),
      };
      await this.profiles.update(userId, changes);
      return this.toStats({ ...profile, ...changes }, await this.achievements.load(userId));
    });
  }

  /**
   * 프로필을 쓰기 전에 사용자 행을 잠근다.
   * 프로필 행은 없을 수 있어 잠글 수 없으므로, 항상 있는 사용자 행으로 같은 계정의 쓰기를 순서대로 처리한다.
   */
  private async lockProfile(userId: number): Promise<PlayerProfileRow> {
    // 세션은 남아 있는데 사용자가 삭제된 경우
    if (!(await this.users.findByIdForUpdate(userId))) throw new UnauthorizedException();
    // 사용자 행을 잠근 상태라 같은 계정의 다른 요청이 끼어들지 못한다. 평소에는 SELECT 한 번으로 끝난다
    const existing = await this.profiles.findByUserId(userId);
    if (existing) return existing;
    await this.profiles.insertIfAbsent(userId);
    return (await this.profiles.findByUserId(userId))!;
  }

  private toStats(profile: PlayerProfileRow, state: AchievementState): PlayerStatsResponse {
    const { record, earned } = state;
    const progress = progressOf(record.totalExp);
    const title = profile.titleCode === null ? undefined : findAchievement(profile.titleCode);
    return {
      level: progress.level,
      totalExp: record.totalExp,
      expIntoLevel: progress.expIntoLevel,
      expToNextLevel: progress.expToNextLevel,
      currentStreak: record.streak.current,
      longestStreak: record.streak.longest,
      completedTicketCount: record.ticketCount,
      mascotName: profile.mascotName,
      effectsEnabled: profile.effectsEnabled,
      unseenLevelUp:
        progress.level > profile.seenLevel ? { fromLevel: profile.seenLevel, toLevel: progress.level } : null,
      title: title?.reward.type === 'TITLE' ? { code: title.code, name: title.reward.name } : null,
      equipment: {
        head: profile.headItem as ItemCode | null,
        face: profile.faceItem as ItemCode | null,
        hand: profile.handItem as ItemCode | null,
      },
      achievementEarned: earned.length,
      achievementTotal: ACHIEVEMENTS.length,
      unseenAchievements: earned
        .filter((row) => row.seenAt === null)
        .flatMap((row) => findAchievement(row.code) ?? [])
        .map((achievement) => ({ code: achievement.code, name: achievement.displayName })),
      // 퀘스트는 퀘스트 이슈에서 채운다
      unseenQuests: [],
    };
  }
}
