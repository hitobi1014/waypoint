import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CloudModule } from '../src/cloud/cloud.module.js';
import { ProjectModule } from '../src/project/project.module.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

describe('클라우드 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;

  beforeAll(async () => {
    t = await createTestDb();
    seed = seeder(t);
    app = await createAuthApp(t, {}, undefined, [ProjectModule, CloudModule]);
    browser = await loginAsTester(app);
  });
  afterEach(async () => {
    await clearProjects(t);
    await t.pool.query('TRUNCATE cloud_accounts RESTART IDENTITY CASCADE');
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  const postAccount = (values: object = {}) =>
    browser.post('/api/cloud/accounts', { body: { platform: 'Vercel', login: 'main@example.com', ...values } });
  const account = async (values: object = {}): Promise<number> => (await postAccount(values)).body.data.id;
  const postUsage = (projectId: number, accountId: number, values: object = {}) =>
    browser.post('/api/cloud/usages', {
      body: { projectId, accountId, role: 'FE', environment: 'PRODUCTION', ...values },
    });
  const overview = async () => (await browser.get('/api/cloud')).body.data;

  it('로그인하지 않으면 401', async () => {
    expect((await app.browser().get('/api/cloud')).status).toBe(401);
  });

  it('계정 생성, 수정, 삭제. 생략한 값은 null', async () => {
    const created = await postAccount({ login: ' main@example.com ', plan: ' ' });
    expect(created.status).toBe(201);
    const { id } = created.body.data;
    expect(created.body.data).toEqual({
      id,
      platform: 'Vercel',
      login: 'main@example.com',
      plan: null,
      slotLimit: null,
      consoleUrl: null,
      price: null,
      currency: null,
      billingCycle: null,
      renewsOn: null,
      memo: null,
    });

    const updated = await browser.patch(`/api/cloud/accounts/${id}`, {
      body: {
        platform: 'Vercel',
        login: 'main@example.com',
        plan: 'Pro',
        price: 20.5,
        currency: 'USD',
        billingCycle: 'MONTHLY',
      },
    });
    expect(updated.body.data).toMatchObject({ plan: 'Pro', price: 20.5, currency: 'USD', billingCycle: 'MONTHLY' });

    expect((await browser.delete(`/api/cloud/accounts/${id}`)).status).toBe(204);
    const gone = await browser.delete(`/api/cloud/accounts/${id}`);
    expect(gone.status).toBe(404);
    expect(gone.body.error.code).toBe('CLOUD_ACCOUNT_NOT_FOUND');
  });

  it('같은 플랫폼에 다른 계정은 되고, 같은 계정은 대소문자가 달라도 409', async () => {
    const id = await account();
    const sub = await postAccount({ login: 'sub@example.com' });
    expect(sub.status).toBe(201);
    const duplicate = await postAccount({ platform: 'vercel', login: 'MAIN@example.com' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('CLOUD_ACCOUNT_DUPLICATE');
    const renamed = await browser.patch(`/api/cloud/accounts/${sub.body.data.id}`, {
      body: { platform: 'Vercel', login: 'main@example.com' },
    });
    expect(renamed.status).toBe(409);
    // 자기 자신은 그대로 저장할 수 있다
    const same = await browser.patch(`/api/cloud/accounts/${id}`, {
      body: { platform: 'Vercel', login: 'main@example.com' },
    });
    expect(same.status).toBe(200);
  });

  it('항목 생성, 수정, 삭제. 같은 역할을 여러 개 둘 수 있다', async () => {
    const projectId = (await seed.project()).id;
    const accountId = await account();
    const first = await postUsage(projectId, accountId, { role: 'DB' });
    expect(first.status).toBe(201);
    const second = await postUsage(projectId, accountId, { role: 'DB', environment: 'DEVELOPMENT' });
    expect((await overview()).usages.map((u: { id: number }) => u.id)).toEqual([
      first.body.data.id,
      second.body.data.id,
    ]);

    const id = first.body.data.id;
    const updated = await browser.patch(`/api/cloud/usages/${id}`, {
      body: {
        projectId,
        accountId,
        role: 'DOMAIN',
        environment: 'PRODUCTION',
        logUrl: 'https://example.com/logs',
        price: 12.2,
        currency: 'USD',
        billingCycle: 'YEARLY',
        renewsOn: '2027-12-03',
      },
    });
    expect(updated.body.data).toMatchObject({
      role: 'DOMAIN',
      logUrl: 'https://example.com/logs',
      price: 12.2,
      renewsOn: '2027-12-03',
    });

    expect((await browser.delete(`/api/cloud/usages/${id}`)).status).toBe(204);
    expect((await browser.delete(`/api/cloud/usages/${id}`)).body.error.code).toBe('CLOUD_USAGE_NOT_FOUND');
  });

  it('없는 프로젝트나 계정이면 404', async () => {
    const projectId = (await seed.project()).id;
    const accountId = await account();
    expect((await postUsage(999, accountId)).body.error.code).toBe('PROJECT_NOT_FOUND');
    expect((await postUsage(projectId, 999)).body.error.code).toBe('CLOUD_ACCOUNT_NOT_FOUND');
  });

  it('쓰는 프로젝트가 있는 계정은 삭제하지 못한다', async () => {
    const accountId = await account();
    await postUsage((await seed.project()).id, accountId);
    const res = await browser.delete(`/api/cloud/accounts/${accountId}`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CLOUD_ACCOUNT_IN_USE');
  });

  it('삭제된 프로젝트의 항목은 보이지 않고, 계정 삭제를 막지 않는다', async () => {
    const projectId = (await seed.project()).id;
    const accountId = await account();
    const usageId = (await postUsage(projectId, accountId)).body.data.id;
    await t.pool.query('UPDATE projects SET deleted_at = NOW() WHERE id = $1', [projectId]);

    expect((await overview()).usages).toEqual([]);
    expect((await browser.delete(`/api/cloud/usages/${usageId}`)).status).toBe(404);
    expect((await browser.delete(`/api/cloud/accounts/${accountId}`)).status).toBe(204);
  });

  it.each([
    ['javascript:alert(1)'],
    ['postgres://user:pw@db.example.com/app'],
    ['https://user:pw@example.com'],
    ['example.com'],
  ])('링크로 쓸 수 없는 주소는 400: %s', async (consoleUrl) => {
    expect((await postAccount({ consoleUrl })).status).toBe(400);
  });

  it.each([
    [{ price: 10 }],
    [{ price: 0, currency: 'USD', billingCycle: 'YEARLY' }],
    [{ price: 1.234, currency: 'USD', billingCycle: 'YEARLY' }],
    [{ slotLimit: 0 }],
    [{ login: '  ' }],
  ])('잘못된 값은 400: %j', async (values) => {
    expect((await postAccount(values)).status).toBe(400);
  });

  it('요금이 없으면 통화와 주기는 지운다', async () => {
    const res = await postAccount({ currency: 'USD', billingCycle: 'YEARLY' });
    expect(res.body.data).toMatchObject({ price: null, currency: null, billingCycle: null });
  });
});
