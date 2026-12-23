import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import type { ExpEventRow, ExpSourceType, MilestoneRow, NewExpEventRow, TicketRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { TicketStatsRepository } from '../ticket/ticket-stats.repository.js';
import { ExpEventRepository } from './exp-event.repository.js';
import { isOnTime, MILESTONE_EXP, ticketExp } from './exp-policy.js';

/**
 * EXP 지급과 회수는 모두 여기를 지난다.
 *
 * 상태 변경과 함께 커밋되거나 함께 롤백되어야 하므로 호출자의 트랜잭션이 필수다 (MANDATORY).
 * 동시 요청은 호출자가 대상 행을 `FOR UPDATE` 로 잠가서 막고, 잠금이 풀려도
 * `(source_type, source_id)` 유니크와 `ON CONFLICT DO NOTHING` 이 이력 중복을 막는다.
 */
@Injectable()
export class ExpService {
  constructor(
    private readonly events: ExpEventRepository,
    private readonly tickets: TicketStatsRepository,
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
  ) {}

  /**
   * 티켓의 현재 상태에 이력을 맞춘다. 상태가 바뀌었거나 새로 만든 경우에,
   * 우선순위, 마감일, 제목까지 모두 반영한 뒤 호출한다.
   *
   * @param userId 상태를 바꾼 계정. 이력이 이미 있으면 처음 받은 계정의 것으로 남는다
   */
  async syncTicket(ticket: TicketRow, userId: number): Promise<void> {
    this.transactions.requireActive();
    const isSubtask = ticket.parentTicketId !== null;
    const sourceType: ExpSourceType = isSubtask ? 'SUBTASK' : 'TICKET';

    if (ticket.status !== 'DONE') {
      await this.events.revoke(sourceType, ticket.id, this.clock.now());
      return;
    }
    const now = this.clock.now();
    await this.grant({
      userId,
      sourceType,
      sourceId: ticket.id,
      title: ticket.title,
      amount: ticketExp(isSubtask, ticket.priority, ticket.dueDate, now),
      awardedAt: now,
      priority: isSubtask ? null : ticket.priority,
      onTime: isOnTime(ticket.dueDate, now),
    });
  }

  /**
   * 마일스톤의 현재 상태에 이력을 맞춘다. 상태가 바뀐 경우에 호출한다.
   * 빈 마일스톤을 완료 처리해 얻지 못하도록, DONE 이 되는 시점에 완료 티켓이 있어야 지급하거나 되살린다.
   */
  async syncMilestone(milestone: MilestoneRow, userId: number): Promise<void> {
    this.transactions.requireActive();
    if (milestone.status !== 'DONE') {
      await this.events.revoke('MILESTONE', milestone.id, this.clock.now());
      return;
    }
    if (!(await this.tickets.existsDoneTicket(milestone.id))) return;

    await this.grant({
      userId,
      sourceType: 'MILESTONE',
      sourceId: milestone.id,
      title: milestone.title,
      amount: MILESTONE_EXP,
      awardedAt: this.clock.now(),
    });
  }

  /**
   * 업적 보상 지급. 업적은 회수하지 않으므로 이 이력도 회수되지 않는다.
   * @param silent 첫 판정의 보상이면 true. 누적 EXP 에만 넣고 최근 이력에서 뺀다
   * @returns 새로 만든 이력. 이미 있으면 undefined
   */
  grantAchievement(
    userId: number,
    userAchievementId: number,
    title: string,
    amount: number,
    silent: boolean,
  ): Promise<ExpEventRow | undefined> {
    this.transactions.requireActive();
    return this.events.insertIfAbsent({
      userId,
      sourceType: 'ACHIEVEMENT',
      sourceId: userAchievementId,
      title,
      amount,
      awardedAt: this.clock.now(),
      backfilled: silent,
    });
  }

  /** 퀘스트 보상 지급. 달성한 퀘스트는 회수하지 않으므로 이 이력도 회수되지 않는다 */
  grantQuest(userId: number, userQuestId: number, title: string, amount: number): Promise<ExpEventRow | undefined> {
    this.transactions.requireActive();
    return this.events.insertIfAbsent({
      userId,
      sourceType: 'QUEST',
      sourceId: userQuestId,
      title,
      amount,
      awardedAt: this.clock.now(),
    });
  }

  /** 대상 하나당 이력은 1건이다. 없으면 만들고, 있으면(동시 요청이 먼저 만든 경우 포함) 되살린다 */
  private async grant(values: NewExpEventRow): Promise<void> {
    const created = await this.events.insertIfAbsent(values);
    if (!created) await this.events.restore(values.sourceType, values.sourceId);
  }
}
