import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, inArray, isNotNull, isNull, ne, sql } from 'drizzle-orm';
import { BaseRepository } from '../db/base.repository.js';
import { tickets, type TicketStatus } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

export interface MilestoneTicketCount {
  total: number;
  done: number;
}

export interface RecentTicket {
  id: number;
  title: string;
  status: TicketStatus;
}

/**
 * 프로젝트, 마일스톤 화면이 쓰는 티켓 집계 (읽기 전용).
 * 모든 집계는 서브태스크(`parent_ticket_id` 가 있는 티켓)를 뺀다. 이 기준은 여기서만 관리한다.
 * 티켓 조회/수정은 티켓 도메인(#39)이 이 모듈을 확장한다.
 */
@Injectable()
export class TicketStatsRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  /** 프로젝트별 티켓 수. 티켓이 없는 프로젝트는 결과에 없다 */
  async countByProjectIds(projectIds: number[]): Promise<Map<number, number>> {
    if (projectIds.length === 0) return new Map();
    const rows = await this.db
      .select({ projectId: tickets.projectId, total: count() })
      .from(tickets)
      .where(and(inArray(tickets.projectId, projectIds), isNull(tickets.parentTicketId)))
      .groupBy(tickets.projectId);
    return new Map(rows.map((row) => [row.projectId, row.total]));
  }

  /** 프로젝트별 진행률(0~100, 완료 티켓 비율의 내림). 티켓이 없는 프로젝트는 결과에 없다 */
  async progressByProjectIds(projectIds: number[]): Promise<Map<number, number>> {
    if (projectIds.length === 0) return new Map();
    const rows = await this.db
      .select({
        projectId: tickets.projectId,
        progress: sql<number>`(SUM(CASE WHEN ${tickets.status} = 'DONE' THEN 100 ELSE 0 END) / COUNT(*))::int`,
      })
      .from(tickets)
      .where(and(inArray(tickets.projectId, projectIds), isNull(tickets.parentTicketId)))
      .groupBy(tickets.projectId);
    return new Map(rows.map((row) => [row.projectId, row.progress]));
  }

  /** 상태별 티켓 수. 티켓이 있는 상태만 들어 있다 */
  async countByStatus(projectId: number): Promise<Map<TicketStatus, number>> {
    const rows = await this.db
      .select({ status: tickets.status, total: count() })
      .from(tickets)
      .where(and(eq(tickets.projectId, projectId), isNull(tickets.parentTicketId)))
      .groupBy(tickets.status);
    return new Map(rows.map((row) => [row.status, row.total]));
  }

  /** 마일스톤별 티켓 수(전체, 완료). 티켓이 없는 마일스톤은 결과에 없다 */
  async countByMilestone(projectId: number): Promise<Map<number, MilestoneTicketCount>> {
    const rows = await this.db
      .select({
        milestoneId: tickets.milestoneId,
        total: count(),
        done: sql<number>`COUNT(*) FILTER (WHERE ${tickets.status} = 'DONE')::int`,
      })
      .from(tickets)
      .where(and(eq(tickets.projectId, projectId), isNotNull(tickets.milestoneId), isNull(tickets.parentTicketId)))
      .groupBy(tickets.milestoneId);
    return new Map(rows.map((row) => [row.milestoneId!, { total: row.total, done: row.done }]));
  }

  /** 최근 수정한 미완료(DONE 제외) 티켓 */
  findRecentOpen(projectId: number, limit: number): Promise<RecentTicket[]> {
    return this.db
      .select({ id: tickets.id, title: tickets.title, status: tickets.status })
      .from(tickets)
      .where(and(eq(tickets.projectId, projectId), ne(tickets.status, 'DONE'), isNull(tickets.parentTicketId)))
      .orderBy(desc(tickets.updatedAt), desc(tickets.id))
      .limit(limit);
  }

  /** 미완료(DONE 제외) 티켓 수 */
  async countOpen(projectId: number): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(tickets)
      .where(and(eq(tickets.projectId, projectId), ne(tickets.status, 'DONE'), isNull(tickets.parentTicketId)));
    return row.total;
  }

  /** 마일스톤에 완료한 티켓(서브태스크 제외)이 있는가 */
  async existsDoneTicket(milestoneId: number): Promise<boolean> {
    const rows = await this.db
      .select({ id: tickets.id })
      .from(tickets)
      .where(and(eq(tickets.milestoneId, milestoneId), eq(tickets.status, 'DONE'), isNull(tickets.parentTicketId)))
      .limit(1);
    return rows.length > 0;
  }
}
