import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ClientBase } from 'pg';

/**
 * 마이그레이션 폴더. 스키마 원본은 Flyway SQL 이다.
 *  - 기존 V1~V15: Kotlin 백엔드 쪽 (컷오버 때 backend-nest/db/migration 으로 옮긴다)
 *  - 새 V16~: backend-nest/db/migration
 * 배포 파이프라인(#45)도 두 폴더를 함께 Flyway 에 넘긴다.
 */
export const MIGRATION_DIRS = [
  join(import.meta.dirname, '../../../backend/src/main/resources/db/migration'),
  join(import.meta.dirname, '../../db/migration'),
];

export interface MigrationFile {
  version: number;
  name: string;
  path: string;
}

export function migrationFiles(dirs: string[] = MIGRATION_DIRS): MigrationFile[] {
  const files = dirs.flatMap((dir) =>
    readdirSync(dir)
      .filter((name) => /^V\d+__.+\.sql$/.test(name))
      .map((name) => ({ version: Number(/^V(\d+)__/.exec(name)![1]), name, path: join(dir, name) })),
  );
  const versions = files.map((file) => file.version);
  if (new Set(versions).size !== versions.length) {
    throw new Error(`마이그레이션 버전이 중복됩니다: ${versions.sort((a, b) => a - b).join(', ')}`);
  }
  return files.sort((a, b) => a.version - b.version);
}

/** 버전 순서대로 모든 마이그레이션을 적용한다 */
export async function applyMigrations(client: ClientBase, dirs?: string[]): Promise<void> {
  for (const file of migrationFiles(dirs)) {
    try {
      await client.query(readFileSync(file.path, 'utf8'));
    } catch (error) {
      throw new Error(`마이그레이션 실패: ${file.name}: ${(error as Error).message}`, { cause: error });
    }
  }
}
