import { defineConfig } from 'vitest/config';

/** 실제 PostgreSQL(Testcontainers, Docker 필요)이 필요한 테스트 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.db-spec.ts'],
    globalSetup: ['./test/support/db-global-setup.ts'],
    testTimeout: 30_000,
    hookTimeout: 180_000,
  },
});
