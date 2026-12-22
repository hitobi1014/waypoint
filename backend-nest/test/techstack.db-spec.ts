import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ProjectModule } from '../src/project/project.module.js';
import { TechStackModule } from '../src/techstack/techstack.module.js';
import { createAuthApp, loginAsTester, type AuthApp } from './support/auth-app.js';
import type { Browser } from './support/browser.js';
import { clearProjects, seeder } from './support/seed.js';
import { createTestDb, type TestDb } from './support/test-db.js';

describe('기술스택 API', () => {
  let t: TestDb;
  let app: AuthApp;
  let browser: Browser;
  let seed: ReturnType<typeof seeder>;
  let projectId: number;

  beforeAll(async () => {
    t = await createTestDb();
    seed = seeder(t);
    app = await createAuthApp(t, {}, undefined, [ProjectModule, TechStackModule]);
    browser = await loginAsTester(app);
  });
  afterEach(async () => {
    await clearProjects(t);
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  const project = async (name = '프로젝트') => (await seed.project({ name })).id;
  const body = (name: string, values: object = {}) => ({
    projectId,
    category: 'ETC',
    name,
    version: null,
    description: null,
    ...values,
  });
  const create = (name: string, values: object = {}) => browser.post('/api/tech-stacks', { body: body(name, values) });
  const update = (id: number, name: string, values: object = {}) => {
    const { projectId: _ignored, ...form } = body(name, values);
    return browser.patch(`/api/tech-stacks/${id}`, { body: form });
  };
  const list = () => browser.get(`/api/tech-stacks?projectId=${projectId}`);
  const names = async (): Promise<string[]> => (await list()).body.data.map((s: { name: string }) => s.name);
  const suggest = (query: string) =>
    browser.get(`/api/tech-stacks/suggestions?projectId=${projectId}&query=${encodeURIComponent(query)}`);
  const suggestNames = async (query: string): Promise<string[]> =>
    (await suggest(query)).body.data.map((s: { name: string }) => s.name);

  const test = (name: string, fn: () => Promise<void>) =>
    it(name, async () => {
      projectId = await project('현재 프로젝트');
      await fn();
    });

  it('로그인하지 않으면 401', async () => {
    expect((await app.browser().get('/api/tech-stacks?projectId=1')).status).toBe(401);
  });

  test('생성, 조회, 수정, 삭제. 문자열은 앞뒤 공백을 제거하고 빈 값은 null', async () => {
    const created = await create('  React  ', { category: 'FRONTEND', version: ' 19 ', description: '   ' });
    expect(created.status).toBe(201);
    expect(created.body.data).toEqual({
      id: expect.any(Number),
      projectId,
      category: 'FRONTEND',
      name: 'React',
      version: '19',
      description: null,
    });
    const id = created.body.data.id;

    const updated = await update(id, 'Vue', { category: 'ETC', version: null, description: ' 설명 ' });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ name: 'Vue', category: 'ETC', version: null, description: '설명' });
    expect(await names()).toEqual(['Vue']);

    expect((await browser.delete(`/api/tech-stacks/${id}`)).status).toBe(204);
    expect((await list()).body.data).toEqual([]);
    expect((await browser.delete(`/api/tech-stacks/${id}`)).status).toBe(404);
    const gone = await update(id, 'x');
    expect(gone.status).toBe(404);
    expect(gone.body.error.code).toBe('TECH_STACK_NOT_FOUND');
  });

  test('version, description 을 생략해도 null 로 저장한다', async () => {
    const res = await browser.post('/api/tech-stacks', { body: { projectId, category: 'ETC', name: 'x' } });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ version: null, description: null });
  });

  test('검증 실패는 400 INVALID_INPUT, 길이는 공백 제거 후 기준', async () => {
    expect(
      (await create(`  ${'a'.repeat(100)}  `, { version: 'v'.repeat(50), description: 'd'.repeat(200) })).status,
    ).toBe(201);
    const invalid: object[] = [
      body('   '),
      body('a'.repeat(101)),
      body('b', { version: 'v'.repeat(51) }),
      body('c', { description: 'd'.repeat(201) }),
      body('d', { category: 'MOBILE' }),
      { projectId, name: 'x' },
      { projectId, category: 'ETC' },
      body('e', { projectId: 0 }),
    ];
    for (const payload of invalid) {
      const res = await browser.post('/api/tech-stacks', { body: payload });
      expect(res.status, JSON.stringify(payload)).toBe(400);
      expect(res.body.error.code).toBe('INVALID_INPUT');
    }
  });

  test('길이는 UTF-16 코드 유닛 기준이다', async () => {
    expect((await create('😀'.repeat(50))).status).toBe(201); // 100 유닛
    expect((await create('😀'.repeat(51))).status).toBe(400); // 102 유닛
  });

  test('분류 선언 순서(알파벳순 아님) → 등록 순. 수정해도 순서는 유지', async () => {
    await create('Docker', { category: 'DEVOPS' });
    await create('기타', { category: 'ETC' });
    await create('Spring', { category: 'BACKEND' });
    const first = (await create('React', { category: 'FRONTEND' })).body.data.id;
    await create('Vite', { category: 'FRONTEND' });
    await create('Kotlin', { category: 'LANGUAGE' });
    await create('Supabase', { category: 'DATABASE' });

    expect(await names()).toEqual(['Kotlin', 'React', 'Vite', 'Spring', 'Supabase', 'Docker', '기타']);

    await update(first, 'React 수정', { category: 'FRONTEND' });
    expect(await names()).toEqual(['Kotlin', 'React 수정', 'Vite', 'Spring', 'Supabase', 'Docker', '기타']);

    // 분류를 바꾸면 새 분류 안에서 등록 순 (Spring 뒤)
    await update(first, 'React 수정', { category: 'BACKEND' });
    expect(await names()).toEqual(['Kotlin', 'Vite', 'Spring', 'React 수정', 'Supabase', 'Docker', '기타']);
  });

  test('이름 중복은 대소문자, 앞뒤 공백, 분류와 무관하게 409. 자기 이름의 대소문자 변경은 성공', async () => {
    const id = (await create('react', { category: 'FRONTEND' })).body.data.id;
    const vue = (await create('Vue', { category: 'FRONTEND' })).body.data.id;

    for (const [name, values] of [
      ['react', {}],
      ['REACT', {}],
      ['  React  ', {}],
      ['React', { category: 'TOOL' }],
    ] as const) {
      const res = await create(name, values);
      expect(res.status, name).toBe(409);
      expect(res.body.error.code).toBe('TECH_STACK_DUPLICATE');
    }
    expect((await update(vue, 'React')).status).toBe(409);
    expect((await update(id, 'React')).status).toBe(200);

    // 다른 프로젝트에는 같은 이름을 쓸 수 있다
    expect((await create('React', { projectId: await project('다른 프로젝트') })).status).toBe(201);
  });

  test('같은 이름을 동시에 등록하면 하나만 성공하고 나머지는 500 이 아니라 409', async () => {
    const results = await Promise.all(
      ['Redis', 'redis', 'REDIS', ' Redis ', 'reDis', 'rEDIS'].map((name) => create(name)),
    );
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409, 409]);
    for (const res of results.filter((r) => r.status === 409)) {
      expect(res.body.error.code).toBe('TECH_STACK_DUPLICATE');
    }
    expect(await names()).toHaveLength(1);
  });

  test('다른 항목과 같은 이름으로 동시에 바꿔도 409 이다', async () => {
    const a = (await create('A')).body.data.id;
    const b = (await create('B')).body.data.id;
    const results = await Promise.all([update(a, 'Same'), update(b, 'same')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  test('없거나 삭제된 프로젝트의 항목은 조회, 생성, 수정, 삭제, 추천할 수 없다', async () => {
    const id = (await create('React')).body.data.id;
    await browser.delete(`/api/projects/${projectId}`);

    const responses = [
      await browser.get(`/api/tech-stacks?projectId=${projectId}`),
      await browser.get('/api/tech-stacks?projectId=999999'),
      await suggest('re'),
      await create('Vue'),
      await update(id, 'Vue'),
      await browser.delete(`/api/tech-stacks/${id}`),
    ];
    for (const res of responses) {
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('PROJECT_NOT_FOUND');
    }
  });

  test('projectId 가 없거나 0 이하이면 400', async () => {
    expect((await browser.get('/api/tech-stacks')).status).toBe(400);
    expect((await browser.get('/api/tech-stacks?projectId=0')).status).toBe(400);
    expect((await browser.get('/api/tech-stacks/suggestions?projectId=0&query=a')).status).toBe(400);
  });

  describe('자동완성', () => {
    test('현재 프로젝트의 이름과 삭제된 프로젝트는 제외, 대소문자는 묶어 최근 표기와 분류를 사용', async () => {
      const old = await project('옛 프로젝트');
      const recent = await project('최근 프로젝트');
      const deleted = await project('삭제될 프로젝트');
      const add = (name: string, category: string, owner: number) => create(name, { category, projectId: owner });
      await add('react', 'ETC', old);
      await add('React', 'FRONTEND', recent);
      await add('Redis', 'DATABASE', old);
      await add('Preact', 'FRONTEND', old);
      await add('Relay', 'TOOL', deleted);
      await add('ReCharts', 'TOOL', old);
      await add('recharts', 'TOOL', projectId); // 현재 프로젝트에 있음
      await browser.delete(`/api/projects/${deleted}`);

      const res = await suggest('RE');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([
        { name: 'Preact', category: 'FRONTEND' },
        { name: 'React', category: 'FRONTEND' },
        { name: 'Redis', category: 'DATABASE' },
      ]);
    });

    test('같은 항목의 표기는 가장 최근 등록 기준이다 (같은 시각이면 id 가 큰 쪽)', async () => {
      const a = await project('a');
      const b = await project('b');
      await create('node.js', { category: 'BACKEND', projectId: a });
      await create('Node.JS', { category: 'LANGUAGE', projectId: b });
      // 같은 시각(트랜잭션 내 NOW() 와 무관하게 직접 맞춘다)
      await t.pool.query("UPDATE project_tech_stacks SET created_at = '2026-01-01T00:00:00Z'");
      expect((await suggest('node')).body.data).toEqual([{ name: 'Node.JS', category: 'LANGUAGE' }]);
    });

    test('검색어가 비었거나 생략되면 빈 배열', async () => {
      const other = await project('다른 프로젝트');
      await create('React', { projectId: other });
      expect((await suggest('')).body.data).toEqual([]);
      expect((await suggest('   ')).body.data).toEqual([]);
      const omitted = await browser.get(`/api/tech-stacks/suggestions?projectId=${projectId}`);
      expect(omitted.body.data).toEqual([]);
    });

    test('응답 항목은 name, category 만 갖는다', async () => {
      await create('React', { projectId: await project('다른 프로젝트') });
      expect(Object.keys((await suggest('rea')).body.data[0]).sort()).toEqual(['category', 'name']);
    });

    test('%, _, ! 는 글자로 검색하고 이름순 최대 10개', async () => {
      const other = await project('다른 프로젝트');
      for (const name of ['100%', 'a_b', 'axb', 'hey!', 'C#']) await create(name, { projectId: other });
      for (let i = 11; i >= 0; i--) await create(`lib-${String(i).padStart(2, '0')}`, { projectId: other });

      expect(await suggestNames('%')).toEqual(['100%']);
      expect(await suggestNames('_')).toEqual(['a_b']);
      expect(await suggestNames('a_b')).toEqual(['a_b']);
      expect(await suggestNames('!')).toEqual(['hey!']);
      expect(await suggestNames('lib')).toEqual(
        Array.from({ length: 10 }, (_, i) => `lib-${String(i).padStart(2, '0')}`),
      );
    });

    test('이름순은 로케일이 아니라 코드 순서이다 (대소문자 묶음 키 기준)', async () => {
      const other = await project('다른 프로젝트');
      for (const name of ['c++', 'C#', 'cobol', 'Clojure', '가나다', 'zig']) await create(name, { projectId: other });
      expect(await suggestNames('c')).toEqual(['C#', 'c++', 'Clojure', 'cobol']);
    });
  });

  it('CSRF 토큰이 없는 쓰기는 403', async () => {
    projectId = await project();
    expect((await browser.post('/api/tech-stacks', { body: body('x'), csrf: false })).status).toBe(403);
  });
});
