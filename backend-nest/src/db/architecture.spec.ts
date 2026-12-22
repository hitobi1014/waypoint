import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { getTableConfig } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import { SOFT_DELETE_TABLES } from './active.js';
import { ALL_TABLES_BY_EXPORT_NAME } from './schema/all-tables.js';

const SRC = join(import.meta.dirname, '..');
const SOFT_DELETE_NAMES = Object.keys(SOFT_DELETE_TABLES);

/** import 문에서 soft delete 테이블을 가져오는 줄을 찾는다 (`* as schema` 도 포함) */
export function findSoftDeleteImports(source: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(/import\s+(?:type\s+)?([^;]*?)\s+from\s+['"]([^'"]+)['"]/gs)) {
    const [, imported, from] = match;
    if (!/(^|\/)db\/schema(\/|$)|(^|\/)schema\/(projects|milestones|documents)(\.js)?$/.test(from)) continue;
    if (/\*\s+as\s+\w+/.test(imported)) found.push(`* (${from})`);
    for (const name of SOFT_DELETE_NAMES) {
      if (new RegExp(`(^|[\\s{,])${name}(\\s+as\\s+\\w+)?\\s*(?=[,}]|$)`).test(imported)) found.push(name);
    }
  }
  return found;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

describe('soft delete 규칙', () => {
  it('soft delete 테이블 목록이 deleted_at 컬럼이 있는 테이블과 정확히 같다', () => {
    const withDeletedAt = ALL_TABLES_BY_EXPORT_NAME.filter(([, table]) =>
      getTableConfig(table).columns.some((column) => column.name === 'deleted_at'),
    )
      .map(([key]) => key)
      .sort();
    expect(SOFT_DELETE_NAMES.sort()).toEqual(withDeletedAt);
  });

  it('레포지토리와 db/ 밖에서는 soft delete 테이블을 import 하지 않는다', () => {
    const violations = sourceFiles(SRC)
      .filter((file) => !relative(SRC, file).startsWith('db/'))
      .filter((file) => !file.endsWith('.repository.ts') && !file.endsWith('.spec.ts'))
      .map((file) => ({ file: relative(SRC, file), imports: findSoftDeleteImports(readFileSync(file, 'utf8')) }))
      .filter((entry) => entry.imports.length > 0);
    expect(violations, '서비스 등은 레포지토리 메서드를 통해서만 접근해야 합니다 (db/active.ts 참고)').toEqual([]);
  });

  describe('검사기 자체', () => {
    it('금지된 import 를 찾는다', () => {
      expect(findSoftDeleteImports(`import { projects } from '../db/schema/index.js';`)).toEqual(['projects']);
      expect(findSoftDeleteImports(`import { tickets, documents as docs } from '../../db/schema/index.js';`)).toEqual([
        'documents',
      ]);
      expect(findSoftDeleteImports(`import type { milestones } from './db/schema/milestones.js';`)).toEqual([
        'milestones',
      ]);
      expect(findSoftDeleteImports(`import * as schema from '../db/schema/index.js';`)).toEqual([
        '* (../db/schema/index.js)',
      ]);
    });

    it('허용되는 import 는 통과시킨다', () => {
      expect(findSoftDeleteImports(`import { tickets, labels } from '../db/schema/index.js';`)).toEqual([]);
      expect(findSoftDeleteImports(`import { projectMeta, type ProjectRow } from '../db/schema/projects.js';`)).toEqual(
        [],
      );
      expect(findSoftDeleteImports(`import { projects } from './somewhere-else.js';`)).toEqual([]);
    });
  });
});
