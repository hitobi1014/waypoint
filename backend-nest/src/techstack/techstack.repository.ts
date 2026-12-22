import { Injectable } from '@nestjs/common';
import { and, asc, eq, ne, sql } from 'drizzle-orm';
import { inActiveProject } from '../db/active.js';
import { BaseRepository } from '../db/base.repository.js';
import { projectTechStacks, TECH_CATEGORIES, type ProjectTechStackRow, type TechCategory } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';

export interface TechStackValues {
  category: TechCategory;
  name: string;
  version: string | null;
  description: string | null;
}

/** 분류의 선언 순서(알파벳순이 아니다). 분류는 문자열로 저장되므로 DB 정렬에는 이 순서를 직접 알려준다 */
const CATEGORY_ORDER = sql.raw(`ARRAY[${TECH_CATEGORIES.map((category) => `'${category}'`).join(',')}]::varchar[]`);

@Injectable()
export class TechStackRepository extends BaseRepository {
  constructor(transactions: TransactionManager) {
    super(transactions);
  }

  async findById(id: number): Promise<ProjectTechStackRow | undefined> {
    const [row] = await this.db.select().from(projectTechStacks).where(eq(projectTechStacks.id, id));
    return row;
  }

  /** 분류 선언 순서 > 등록 순 > id. DB 의 마이크로초 정밀도로 정렬한다 */
  findByProjectId(projectId: number): Promise<ProjectTechStackRow[]> {
    return this.db
      .select()
      .from(projectTechStacks)
      .where(eq(projectTechStacks.projectId, projectId))
      .orderBy(
        sql`array_position(${CATEGORY_ORDER}, ${projectTechStacks.category})`,
        asc(projectTechStacks.createdAt),
        asc(projectTechStacks.id),
      );
  }

  /** 같은 프로젝트에 같은 이름(대소문자 무시)이 이미 있는가. 수정이면 자기 자신은 제외한다 */
  async existsName(projectId: number, name: string, exceptId?: number): Promise<boolean> {
    const rows = await this.db
      .select({ id: projectTechStacks.id })
      .from(projectTechStacks)
      .where(
        and(
          eq(projectTechStacks.projectId, projectId),
          sql`LOWER(${projectTechStacks.name}) = LOWER(${name})`,
          exceptId === undefined ? undefined : ne(projectTechStacks.id, exceptId),
        ),
      )
      .limit(1);
    return rows.length > 0;
  }

  async insert(projectId: number, values: TechStackValues): Promise<ProjectTechStackRow> {
    const [row] = await this.db
      .insert(projectTechStacks)
      .values({ projectId, ...values })
      .returning();
    return row;
  }

  async update(id: number, values: TechStackValues): Promise<ProjectTechStackRow | undefined> {
    const [row] = await this.db.update(projectTechStacks).set(values).where(eq(projectTechStacks.id, id)).returning();
    return row;
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await this.db
      .delete(projectTechStacks)
      .where(eq(projectTechStacks.id, id))
      .returning({ id: projectTechStacks.id });
    return deleted.length > 0;
  }

  /**
   * 자동완성 후보: 삭제되지 않은 프로젝트들에 등록된 이름 중 검색어가 들어 있고, 현재 프로젝트에는 없는 이름.
   * 대소문자만 다른 이름은 하나로 묶고(`DISTINCT ON`), 가장 최근에 등록한 항목의 표기와 분류를 쓴다.
   * 이름순(`COLLATE "C"`: 코드 순, 로케일 영향 없음)으로 최대 `limit` 개.
   *
   * @param escapedKeyword LIKE 특수문자를 '!' 로 이스케이프한 검색어
   */
  async findSuggestions(
    projectId: number,
    escapedKeyword: string,
    limit: number,
  ): Promise<Array<{ name: string; category: TechCategory }>> {
    const key = sql`LOWER(${projectTechStacks.name}) COLLATE "C"`;
    return this.db
      .selectDistinctOn([key], { name: projectTechStacks.name, category: projectTechStacks.category })
      .from(projectTechStacks)
      .where(
        and(
          sql`LOWER(${projectTechStacks.name}) LIKE LOWER(${`%${escapedKeyword}%`}) ESCAPE '!'`,
          inActiveProject(projectTechStacks.projectId),
          sql`NOT EXISTS (
            SELECT 1 FROM project_tech_stacks mine
            WHERE mine.project_id = ${projectId} AND LOWER(mine.name) = LOWER(${projectTechStacks.name})
          )`,
        ),
      )
      .orderBy(key, sql`${projectTechStacks.createdAt} DESC`, sql`${projectTechStacks.id} DESC`)
      .limit(limit);
  }
}
