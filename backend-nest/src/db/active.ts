import { isNull, sql, type SQL } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { documents, milestones, projects } from './schema/index.js';

/**
 * soft delete 규칙.
 *
 * `projects`, `milestones`, `documents` 는 `deleted_at` 으로 삭제를 표시한다. 기존(Hibernate)에서는
 * `@SQLRestriction` 이 모든 조회, 서브쿼리, 조인에 자동으로 붙었지만 여기서는 쿼리마다 직접 걸어야 한다.
 * 빠뜨리지 않도록 다음을 지킨다.
 *
 *  1. 이 테이블들은 해당 도메인의 `*.repository.ts` 에서만 조회한다. 서비스 등 다른 코드는 테이블을
 *     import 하지 못한다 (`db/architecture.spec.ts` 가 검사한다).
 *  2. 읽는 쿼리는 아래 조각으로 삭제된 행을 거른다.
 *  3. 다른 테이블의 쿼리가 프로젝트에 딸린 데이터를 읽을 때는 `inActiveProject()` 로 삭제된 프로젝트의
 *     데이터를 거른다.
 *  4. 삭제된 행을 일부러 다루는 코드(복구)는 레포지토리 안에서 이름에 `deleted`/`restore` 를 붙여 구분한다.
 */

/** soft delete 테이블 목록. 새로 추가하면 여기에 넣고 테스트(`soft-delete.db-spec.ts`)를 채운다 */
export const SOFT_DELETE_TABLES = { projects, milestones, documents } as const;

/** 삭제되지 않은 행 */
export const active = (table: { deletedAt: PgColumn }): SQL => isNull(table.deletedAt);

/** 삭제되지 않은 프로젝트에 속한 행 (`projectId` 열을 넘긴다) */
export const inActiveProject = (projectId: PgColumn): SQL =>
  sql`EXISTS (SELECT 1 FROM ${projects} WHERE ${projects.id} = ${projectId} AND ${projects.deletedAt} IS NULL)`;

/** 삭제되지 않은 마일스톤에 속한 행 (`milestoneId` 열을 넘긴다) */
export const inActiveMilestone = (milestoneId: PgColumn): SQL =>
  sql`EXISTS (SELECT 1 FROM ${milestones} WHERE ${milestones.id} = ${milestoneId} AND ${milestones.deletedAt} IS NULL)`;
