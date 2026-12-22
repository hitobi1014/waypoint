import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import type { TestProject } from 'vitest/node';
import { applyMigrations } from './migrations.js';

export const TEMPLATE_DB = 'pms_template';

/**
 * Testcontainers 는 DOCKER_HOST 나 /var/run/docker.sock 만 찾는다. OrbStack, Colima 처럼 소켓이 다른 곳에 있는
 * 환경에서는 `docker context` 가 가리키는 주소를 대신 쓴다.
 */
function ensureDockerHost(): void {
  if (process.env.DOCKER_HOST || existsSync('/var/run/docker.sock')) return;
  try {
    const host = execFileSync('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'], {
      encoding: 'utf8',
    }).trim();
    if (host) process.env.DOCKER_HOST = host;
  } catch {
    // docker 가 없으면 Testcontainers 가 자체 에러로 알려준다
  }
}

/**
 * DB 테스트 전체가 쓰는 PostgreSQL 컨테이너를 한 번 띄우고, 모든 마이그레이션을 적용한 템플릿 DB 를 만든다.
 * 테스트 파일마다 이 템플릿을 복제(CREATE DATABASE ... TEMPLATE)해서 쓰므로 서로 완전히 격리된다.
 */
export default async function setup(project: TestProject) {
  ensureDockerHost();
  const container = await new PostgreSqlContainer('postgres:17').start();
  const adminUrl = container.getConnectionUri();

  const admin = new pg.Client({ connectionString: adminUrl });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${TEMPLATE_DB}`);
  await admin.end();

  const template = new pg.Client({ connectionString: withDatabase(adminUrl, TEMPLATE_DB) });
  await template.connect();
  await applyMigrations(template);
  await template.end();

  project.provide('pgAdminUrl', adminUrl);

  return async () => {
    await container.stop();
  };
}

export function withDatabase(connectionUrl: string, database: string): string {
  const url = new URL(connectionUrl);
  url.pathname = `/${database}`;
  return url.toString();
}
