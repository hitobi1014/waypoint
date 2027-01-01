import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { FeedbackModule } from '../src/feedback/feedback.module.js';
import { TicketModule } from '../src/ticket/ticket.module.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { MutableClock } from './support/test-app.js';
import { clearProjects, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

const START = '2026-12-31T03:00:00Z';
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('사진')]);

/** 객체를 메모리에 두는 가짜 R2. 서명 헤더가 있는지도 확인한다 */
class FakeR2 {
  readonly objects = new Map<string, Buffer>();
  failing = false;
  private readonly server: Server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const key = req.url!;
      const signed = req.headers.authorization?.startsWith('AWS4-HMAC-SHA256 Credential=r2-id/');
      if (this.failing || !signed) return res.writeHead(this.failing ? 500 : 403).end();
      if (req.method === 'PUT') this.objects.set(key, Buffer.concat(chunks));
      if (req.method === 'DELETE') this.objects.delete(key);
      const found = this.objects.get(key);
      if (req.method === 'GET') return found ? res.end(found) : res.writeHead(404).end();
      return res.writeHead(req.method === 'DELETE' ? 204 : 200).end();
    });
  });

  async start(): Promise<string> {
    await new Promise<void>((resolve) => this.server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }
  async stop(): Promise<void> {
    await new Promise((resolve) => this.server.close(resolve));
  }
}

describe('의견함 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;
  const r2 = new FakeR2();
  const clock = new MutableClock(new Date(START));
  let projectId: number;
  let accessKey: string;

  beforeAll(async () => {
    t = await createTestDb();
    seed = seeder(t);
    const env = {
      R2_ENDPOINT: await r2.start(),
      R2_BUCKET: 'bucket',
      R2_ACCESS_KEY_ID: 'r2-id',
      R2_SECRET_ACCESS_KEY: 'r2-secret',
    };
    app = await createAuthApp(t, env, clock, [FeedbackModule, TicketModule]);
    browser = await loginAsTester(app);
  });
  beforeEach(async () => {
    projectId = (await seed.project()).id;
    accessKey = (await setEnabled(true)).body.data.accessKey;
  });
  afterEach(async () => {
    await clearProjects(t);
    r2.objects.clear();
    r2.failing = false;
    clock.set(START);
  });
  afterAll(async () => {
    await app.close();
    await r2.stop();
    await t.close();
  });

  const channelPath = () => `/api/projects/${projectId}/feedback-channel`;
  const setEnabled = (enabled: boolean) => browser.put(channelPath(), { body: { enabled } });
  /** 쿠키도 CSRF 토큰도 없는 앱의 요청 */
  const submit = (values: object = {}, ip = '203.0.113.1') =>
    app.browser().post('/api/feedback', {
      body: { accessKey, id: randomUUID(), type: 'BUG', content: '소리가 끊겨요', ...values },
      headers: { 'X-Vercel-Forwarded-For': ip },
    });
  const list = async (query = '') => (await browser.get(`/api/feedback?projectId=${projectId}${query}`)).body.data;
  const photoKey = (id: string) => `/bucket/feedback/${projectId}/${id}.jpg`;

  describe('접수', () => {
    it('앱 사용자는 계정이 없으므로 로그인과 CSRF 토큰 없이 받는다', async () => {
      const id = randomUUID();
      const res = await submit({
        id,
        content: '  소리가 끊겨요  ',
        screen: '메트로놈',
        appVersion: '1.0.0',
        osVersion: 'Android 16',
        device: '',
        replyEmail: 'user@example.com',
      });
      expect(res.status).toBe(201);
      expect(res.body.data).toEqual({ id, photoSaved: true });
      expect(res.headers['set-cookie']).toBeUndefined();

      const { items, nextBefore } = await list();
      expect(nextBefore).toBeNull();
      expect(items).toEqual([
        {
          id: expect.any(Number),
          projectId,
          type: 'BUG',
          status: 'NEW',
          content: '소리가 끊겨요',
          screen: '메트로놈',
          appVersion: '1.0.0',
          osVersion: 'Android 16',
          device: null,
          replyEmail: 'user@example.com',
          hasPhoto: false,
          ticketId: null,
          ticketKey: null,
          createdAt: new Date(START).toISOString(),
        },
      ]);
    });

    it('접수 말고는 모두 로그인이 필요하고 CSRF 검사를 한다', async () => {
      const guest = app.browser();
      for (const path of [
        `/api/feedback?projectId=${projectId}`,
        '/api/feedback/new-counts',
        '/api/feedback/1',
        '/api/feedback/1/photo',
        channelPath(),
      ]) {
        expect((await guest.get(path)).status, path).toBe(401);
      }
      expect((await guest.post('/api/feedback/1/ticket', { body: { title: 'a' }, csrf: false })).body.error.code).toBe(
        'CSRF_TOKEN_INVALID',
      );
      expect((await browser.delete('/api/feedback/1', { csrf: false })).body.error.code).toBe('CSRF_TOKEN_INVALID');
    });

    it('키가 틀리거나, 꺼졌거나, 프로젝트가 삭제되면 받지 않는다', async () => {
      expect((await submit({ accessKey: 'wrong' })).body.error.code).toBe('FEEDBACK_NOT_ACCEPTED');

      await setEnabled(false);
      expect((await submit()).status).toBe(403);

      expect((await setEnabled(true)).body.data.accessKey).toBe(accessKey); // 다시 켜도 키는 그대로
      expect((await submit()).status).toBe(201);

      await t.pool.query('UPDATE projects SET deleted_at = NOW() WHERE id = $1', [projectId]);
      expect((await submit()).status).toBe(403);
    });

    it('같은 id 로 동시에 다시 보내도 한 건만 남는다', async () => {
      const id = randomUUID();
      const results = await Promise.all([submit({ id }), submit({ id }), submit({ id: id.toUpperCase() })]);
      expect(results.map((res) => res.status)).toEqual([201, 201, 201]);
      expect((await list()).items).toHaveLength(1);
    });

    it('잘못된 입력은 400. 사진 원문은 응답에 되돌리지 않는다', async () => {
      const invalid: object[] = [
        { id: 'abc' },
        { type: 'ETC' },
        { content: ' \0 ' },
        { content: 'a'.repeat(1001) },
        { device: 'a'.repeat(101) },
        { replyEmail: 'not-email' },
        { photo: Buffer.from('<svg></svg>').toString('base64') },
        { photo: '!!!!' },
        { photo: Buffer.concat([JPEG, Buffer.alloc(2 * 1024 * 1024)]).toString('base64') },
      ];
      for (const values of invalid) {
        const res = await submit(values);
        expect(res.status, JSON.stringify(values).slice(0, 60)).toBe(400);
        expect(res.text.length).toBeLessThan(1000);
      }
    });

    it('NUL 문자는 지우고 저장한다', async () => {
      expect((await submit({ content: 'a\0b' })).status).toBe(201);
      expect((await list()).items[0].content).toBe('ab');
    });

    it('1MB 를 넘는 본문은 접수 경로만 받는다', async () => {
      const big = Buffer.concat([JPEG, Buffer.alloc(1_500_000)]).toString('base64');
      expect((await submit({ photo: big })).status).toBe(201);
      const other = await browser.put(channelPath(), { body: { enabled: true, photo: big } });
      expect(other.status).toBe(413);
      const huge = await submit({ photo: 'A'.repeat(4_200_000) });
      expect(huge.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    });
  });

  describe('프록시 확인', () => {
    const SECRET = 'proxy-secret-'.repeat(3);
    const TOKEN = 'a'.repeat(43);
    let guarded: AuthApp;
    beforeAll(async () => {
      guarded = await createAuthApp(t, { FEEDBACK_PROXY_SECRET: SECRET }, clock, [FeedbackModule, TicketModule]);
    });
    afterAll(() => guarded.close());

    const send = (headers: Record<string, string>, path = '/api/feedback', body: object = {}) =>
      guarded.browser().post(path, {
        body: { accessKey, id: randomUUID(), type: 'BUG', content: '내용', ...body },
        headers: { 'X-Vercel-Forwarded-For': '203.0.113.1', ...headers },
      });

    it('Vercel 이 붙인 비밀값이 있어야 받는다', async () => {
      expect((await send({ 'X-Feedback-Proxy-Secret': SECRET })).status).toBe(201);
      const rejected: Array<Record<string, string>> = [{}, { 'X-Feedback-Proxy-Secret': 'wrong' }];
      for (const headers of rejected) {
        const res = await send(headers);
        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe('FEEDBACK_NOT_ACCEPTED');
      }
      expect((await list()).items).toHaveLength(1);
    });

    it('본문을 읽기 전에 거절한다', async () => {
      expect((await send({}, '/api/feedback', { photo: 'A'.repeat(4_200_000) })).status).toBe(403);
    });

    it('라우터가 같은 경로로 보는 주소로도 피하지 못한다', async () => {
      // CSRF 토큰은 쿠키와 헤더를 같은 값으로 꾸며 낼 수 있다
      const forged = { Cookie: `XSRF-TOKEN=${TOKEN}`, 'X-XSRF-TOKEN': TOKEN };
      for (const path of ['/api/feedback/', '/API/feedback']) {
        const res = await send(forged, path);
        expect(res.body.error?.code, path).toBe('FEEDBACK_NOT_ACCEPTED');
      }
      expect((await list()).items).toHaveLength(0);
    });
  });

  describe('횟수 제한', () => {
    it('한 곳에서 1시간에 10건까지. 재전송은 세지 않고, 다른 곳과 1시간 뒤에는 받는다', async () => {
      const id = randomUUID();
      await submit({ id });
      for (let i = 0; i < 9; i++) expect((await submit()).status).toBe(201);

      const blocked = await submit();
      expect(blocked.status).toBe(429);
      expect(blocked.body.error.code).toBe('TOO_MANY_FEEDBACKS');
      expect((await submit({ id })).status).toBe(201);
      expect((await submit({}, '203.0.113.2')).status).toBe(201);

      clock.set('2026-12-31T04:00:01Z');
      expect((await submit()).status).toBe(201);
    });

    it('프로젝트마다 하루 200건까지', async () => {
      await t.pool.query(
        `INSERT INTO feedbacks (project_id, client_id, type, content, sender_hash, created_at)
         SELECT $1, gen_random_uuid(), 'BUG', '내용', 'other', $2 FROM generate_series(1, 200)`,
        [projectId, START],
      );
      expect((await submit()).status).toBe(429);
    });

    it('IP 원문은 저장하지 않는다', async () => {
      await submit({}, '198.51.100.7');
      const { rows } = await t.pool.query('SELECT f::text AS row, sender_hash FROM feedbacks f');
      expect(rows[0].row).not.toContain('198.51.100.7');
      expect(rows[0].sender_hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('1년이 지난 의견은 새 의견을 받을 때 지운다', async () => {
      // 시계를 옮기면 로그인도 만료되므로 DB 에서 바로 읽는다
      const contents = async () =>
        (await t.pool.query('SELECT content FROM feedbacks ORDER BY id')).rows.map((row) => row.content);
      await submit({ content: '오래된 의견' });
      clock.set('2027-12-30T03:00:00Z');
      await submit({ content: '364일 뒤' });
      expect(await contents()).toEqual(['오래된 의견', '364일 뒤']);
      clock.set('2027-12-31T03:00:01Z');
      await submit({ content: '1년 뒤' });
      expect(await contents()).toEqual(['364일 뒤', '1년 뒤']);
    });
  });

  describe('사진', () => {
    it('R2 에 저장하고, 로그인한 사용자에게 보여 주고, 의견과 함께 지운다', async () => {
      const id = randomUUID();
      expect((await submit({ id, photo: JPEG.toString('base64') })).body.data.photoSaved).toBe(true);
      expect(r2.objects.get(photoKey(id))).toEqual(JPEG);

      const [feedback] = (await list()).items;
      expect(feedback.hasPhoto).toBe(true);
      const photo = await browser.get(`/api/feedback/${feedback.id}/photo`);
      expect(photo.headers['content-type']).toBe('image/jpeg');
      expect(photo.headers['x-content-type-options']).toBe('nosniff');
      expect(photo.body).toEqual(JPEG);

      expect((await browser.delete(`/api/feedback/${feedback.id}`)).status).toBe(204);
      expect(r2.objects.size).toBe(0);
      expect((await browser.get(`/api/feedback/${feedback.id}`)).body.error.code).toBe('FEEDBACK_NOT_FOUND');
    });

    it('저장에 실패해도 의견은 남고, 같은 id 로 다시 보내면 사진을 저장한다', async () => {
      const body = { id: randomUUID(), photo: JPEG.toString('base64') };
      r2.failing = true;
      expect((await submit(body)).body.data.photoSaved).toBe(false);
      const [feedback] = (await list()).items;
      expect(feedback.hasPhoto).toBe(false);
      expect((await browser.get(`/api/feedback/${feedback.id}/photo`)).body.error.code).toBe(
        'FEEDBACK_PHOTO_NOT_FOUND',
      );

      r2.failing = false;
      expect((await submit(body)).body.data.photoSaved).toBe(true);
      expect((await list()).items).toHaveLength(1);
      expect(r2.objects.size).toBe(1);
    });

    it('사진을 지우지 못하면 의견도 남긴다', async () => {
      await submit({ photo: JPEG.toString('base64') });
      const [feedback] = (await list()).items;
      r2.failing = true;
      const res = await browser.delete(`/api/feedback/${feedback.id}`);
      expect(res.body.error.code).toBe('PHOTO_STORAGE_FAILED');
      expect((await list()).items).toHaveLength(1);
    });

    it('R2 설정이 없으면 의견만 받는다', async () => {
      const without = await createAuthApp(t, {}, clock, [FeedbackModule]);
      try {
        const res = await without.browser().post('/api/feedback', {
          body: { accessKey, id: randomUUID(), type: 'BUG', content: '내용', photo: JPEG.toString('base64') },
        });
        expect(res.status).toBe(201);
        expect(res.body.data.photoSaved).toBe(false);
      } finally {
        await without.close();
      }
    });
  });

  describe('관리', () => {
    it('처음에는 꺼져 있고, 키를 다시 발급하면 이전 키는 막힌다', async () => {
      const other = (await seed.project()).id;
      const path = `/api/projects/${other}/feedback-channel`;
      expect((await browser.get(path)).body.data.enabled).toBe(false);
      expect((await browser.post(`${path}/key`)).body.error.code).toBe('FEEDBACK_CHANNEL_NOT_FOUND');
      expect((await browser.get('/api/projects/999999/feedback-channel')).status).toBe(404);

      const reissued = await browser.post(`${channelPath()}/key`);
      expect(reissued.status).toBe(200);
      expect(reissued.body.data.accessKey).not.toBe(accessKey);
      expect((await submit()).status).toBe(403);
      expect((await submit({ accessKey: reissued.body.data.accessKey })).status).toBe(201);
    });

    it('상태로 거르고 개수를 센다. 다른 프로젝트의 의견은 섞이지 않는다', async () => {
      await submit({ content: '첫째' });
      await submit({ content: '둘째' });
      const [second] = (await list()).items;
      const patched = await browser.patch(`/api/feedback/${second.id}/status`, { body: { status: 'ON_HOLD' } });
      expect(patched.body.data.status).toBe('ON_HOLD');

      expect((await list('&status=NEW')).items.map((f: { content: string }) => f.content)).toEqual(['첫째']);
      expect((await browser.get(`/api/feedback?projectId=${projectId}&status=X`)).status).toBe(400);
      const counts = await browser.get(`/api/feedback/counts?projectId=${projectId}`);
      expect(counts.body.data).toEqual({ NEW: 1, CHECKED: 0, ON_HOLD: 1 });

      const other = (await seed.project()).id;
      expect((await browser.get(`/api/feedback?projectId=${other}`)).body.data.items).toEqual([]);
    });

    it('새 의견 수를 프로젝트별로 센다. 새 의견이 없거나 삭제된 프로젝트는 빠진다', async () => {
      const newCounts = async () => (await browser.get('/api/feedback/new-counts')).body.data;
      await seed.project();
      expect(await newCounts()).toEqual([]);

      await submit();
      await submit();
      expect(await newCounts()).toEqual([{ projectId, total: 2 }]);

      const [latest] = (await list()).items;
      await browser.patch(`/api/feedback/${latest.id}/status`, { body: { status: 'CHECKED' } });
      expect(await newCounts()).toEqual([{ projectId, total: 1 }]);

      await t.pool.query('UPDATE projects SET deleted_at = NOW() WHERE id = $1', [projectId]);
      expect(await newCounts()).toEqual([]);
    });

    it('30건씩 나눠 읽는다', async () => {
      await t.pool.query(
        `INSERT INTO feedbacks (project_id, client_id, type, content, sender_hash)
         SELECT $1, gen_random_uuid(), 'BUG', n::text, 'x' FROM generate_series(1, 31) n`,
        [projectId],
      );
      const first = await list();
      expect(first.items).toHaveLength(30);
      const second = await list(`&before=${first.nextBefore}`);
      expect(second.items.map((f: { content: string }) => f.content)).toEqual(['1']);
      expect(second.nextBefore).toBeNull();
    });

    it('의견으로 티켓을 하나만 만든다. 이메일은 옮기지 않고 링크와 이미지는 풀어 쓴다', async () => {
      await submit({
        content: '소리가 끊겨요\n![x](https://evil.test/a.png) <b>',
        appVersion: '1.0.0',
        replyEmail: 'user@example.com',
      });
      const [feedback] = (await list()).items;
      const create = () => browser.post(`/api/feedback/${feedback.id}/ticket`, { body: { title: '소리 끊김' } });
      const results = await Promise.all([create(), create()]);
      expect(results.map((res) => res.status).sort((a, b) => a - b)).toEqual([201, 409]);

      const updated = (await browser.get(`/api/feedback/${feedback.id}`)).body.data;
      expect(updated.status).toBe('CHECKED');
      const ticket = (await browser.get(`/api/tickets/${updated.ticketId}`)).body.data;
      expect(ticket).toMatchObject({ projectId, title: '소리 끊김', status: 'BACKLOG', priority: 'MEDIUM' });
      expect(updated.ticketKey).toBe(ticket.key);
      expect((await list()).items[0].ticketKey).toBe(ticket.key);
      expect(ticket.description).toBe(
        [
          '> 소리가 끊겨요  ',
          '> !\\[x](https://evil.test/a.png) \\<b>',
          '',
          '- 종류: 버그',
          '- 앱 버전: 1.0.0',
          '',
          `의견함의 의견 #${feedback.id} 에서 만든 티켓입니다.`,
        ].join('\n'),
      );

      // 티켓을 지우면 연결만 풀리고 다시 만들 수 있다
      expect((await browser.delete(`/api/tickets/${updated.ticketId}`)).status).toBe(204);
      expect((await browser.get(`/api/feedback/${feedback.id}`)).body.data.ticketId ?? null).toBeNull();
      expect((await create()).status).toBe(201);
    });
  });
});
