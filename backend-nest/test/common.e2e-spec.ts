import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './support/test-app.js';

describe('공통 규약', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(async () => {
    await t.app.close();
  });

  describe('성공 응답', () => {
    it('data 를 ApiResponse 로 감싼다', async () => {
      const res = await http().get('/t/ok').expect(200);
      expect(res.body).toEqual({ success: true, data: { a: 1 }, timestamp: expect.any(Number) });
    });

    it('data 가 null 이면 data 필드가 빠진다', async () => {
      const res = await http().get('/t/empty').expect(200);
      expect(res.body).toEqual({ success: true, timestamp: expect.any(Number) });
      expect(res.body).not.toHaveProperty('data');
    });

    it('POST 는 201', async () => {
      await http().post('/t/created').send({ title: 'a' }).expect(201);
    });

    it('204 는 본문이 없다', async () => {
      const res = await http().delete('/t/5').expect(204);
      expect(res.text).toBe('');
    });

    it('X-Powered-By 헤더를 내려주지 않는다', async () => {
      const res = await http().get('/t/ok');
      expect(res.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('비즈니스 예외', () => {
    it('404 + 도메인 에러 코드', async () => {
      const res = await http().get('/t/missing').expect(404);
      expect(res.body).toEqual({
        success: false,
        error: { code: 'PROJECT_NOT_FOUND', message: '프로젝트 ID: 3 를 찾을 수 없습니다' },
        timestamp: expect.any(Number),
      });
    });

    it('409 + 한글 메시지', async () => {
      const res = await http().get('/t/duplicate').expect(409);
      expect(res.body.error).toEqual({ code: 'TECH_STACK_DUPLICATE', message: '이미 등록된 기술입니다: React' });
    });

    it('예상하지 못한 에러는 500 이고 내부 메시지를 노출하지 않는다', async () => {
      const res = await http().get('/t/boom').expect(500);
      expect(res.body.error).toEqual({ code: 'INTERNAL_ERROR', message: '예상치 못한 오류가 발생했습니다' });
      expect(JSON.stringify(res.body)).not.toContain('secret');
    });
  });

  describe('본문 검증', () => {
    it('검증 실패는 400 INVALID_INPUT + fieldErrors(거부된 값 포함)', async () => {
      const res = await http().post('/t/created').send({ title: '' }).expect(400);
      expect(res.body.error).toEqual({
        code: 'INVALID_INPUT',
        message: '입력값 검증에 실패했습니다',
        fieldErrors: [{ field: 'title', rejectedValue: '', message: expect.any(String) }],
      });
    });

    it('필수 필드가 없으면 rejectedValue 는 null', async () => {
      const res = await http().post('/t/created').send({}).expect(400);
      expect(res.body.error.fieldErrors).toEqual([
        { field: 'title', rejectedValue: null, message: expect.any(String) },
      ]);
    });

    it('password, content 는 거부된 값을 되돌려 보내지 않는다', async () => {
      const res = await http().post('/t/created').send({ title: 'a', content: 'way too long' }).expect(400);
      expect(res.body.error.fieldErrors[0]).toMatchObject({ field: 'content', rejectedValue: null });
    });

    it('날짜는 yyyy-MM-dd 만 받는다', async () => {
      for (const bad of ['2026-10-22T15:00:00.000Z', '2026-10-22T15:00', '2026-02-30', '20261022', '', 20261022]) {
        const res = await http().post('/t/created').send({ title: 'a', dueDate: bad }).expect(400);
        expect(res.body.error.fieldErrors[0].field).toBe('dueDate');
      }
      const ok = await http().post('/t/created').send({ title: 'a', dueDate: '2026-10-23' }).expect(201);
      expect(ok.body.data.dueDate).toBe('2026-10-23');
    });

    it('PATCH 는 생략한 필드와 null 이 모두 값을 지운다 (null 로 정규화)', async () => {
      const omitted = await http().patch('/t/replace').send({ title: 'a' }).expect(200);
      const explicit = await http().patch('/t/replace').send({ title: 'a', dueDate: null }).expect(200);
      expect(omitted.body.data.dueDate).toBeNull();
      expect(explicit.body.data.dueDate).toBeNull();
    });

    it('문자열은 앞뒤 공백을 제거한다', async () => {
      const res = await http().post('/t/created').send({ title: '  a  ' }).expect(201);
      expect(res.body.data.title).toBe('a');
    });

    it('길이는 UTF-16 코드 유닛 기준이다 (이모지는 2)', async () => {
      await http().post('/t/created').send({ title: '😀😀😀😀😀' }).expect(201); // 10
      await http().post('/t/created').send({ title: '😀😀😀😀😀a' }).expect(400); // 11
    });
  });

  describe('본문 형식', () => {
    it('JSON 형식 오류는 400 INVALID_INPUT', async () => {
      const res = await http().post('/t/created').set('Content-Type', 'application/json').send('{"title":').expect(400);
      expect(res.body.error.code).toBe('INVALID_INPUT');
      expect(res.body.error.message).toContain('요청 본문이 올바르지 않습니다');
    });

    it('JSON 이 아닌 Content-Type 은 415', async () => {
      const res = await http().post('/t/created').type('form').send('title=a').expect(415);
      expect(res.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
    });

    it('문서 본문 최대 길이(10만 자, 한글 3바이트)가 들어가는 크기를 받는다', async () => {
      const big = '가'.repeat(100_000);
      await http().post('/t/created').send({ title: 'a', password: big }).expect(201);
    });

    it('너무 큰 본문은 413', async () => {
      const res = await http()
        .post('/t/created')
        .send({ title: 'a', password: 'x'.repeat(2_000_000) })
        .expect(413);
      expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    });
  });

  describe('경로/쿼리 파라미터', () => {
    it('정상', async () => {
      const res = await http().get('/t/int/7').expect(200);
      expect(res.body.data).toEqual({ id: 7 });
    });

    it('정수가 아니면 400 INVALID_TYPE', async () => {
      const res = await http().get('/t/int/abc').expect(400);
      expect(res.body.error.code).toBe('INVALID_TYPE');
      expect(res.body.error.message).toContain("'id'");
    });

    it('1 미만이면 400 INVALID_INPUT + fieldErrors', async () => {
      const res = await http().get('/t/int/0').expect(400);
      expect(res.body.error).toEqual({
        code: 'INVALID_INPUT',
        message: '입력값 검증에 실패했습니다',
        fieldErrors: [{ field: 'id', rejectedValue: 0, message: '티켓ID는 1 이상이어야 합니다.' }],
      });
    });

    it('안전하지 않은 정수 범위는 INVALID_TYPE', async () => {
      await http().get('/t/int/99999999999999999999').expect(400);
    });

    it('필수 쿼리 파라미터가 없으면 400 MISSING_PARAMETER', async () => {
      const res = await http().get('/t/query').expect(400);
      expect(res.body.error).toEqual({
        code: 'MISSING_PARAMETER',
        message: "필수 파라미터 'projectId'가 누락되었습니다",
      });
    });

    it('쿼리 파라미터 정상', async () => {
      const res = await http().get('/t/query?projectId=4').expect(200);
      expect(res.body.data).toEqual({ projectId: 4 });
    });
  });

  describe('라우팅', () => {
    it('없는 경로는 404 NOT_FOUND', async () => {
      const res = await http().get('/nope').expect(404);
      expect(res.body.error).toEqual({ code: 'NOT_FOUND', message: '요청한 경로를 찾을 수 없습니다' });
    });
  });

  describe('헬스체크', () => {
    it('래퍼 없이 status 만 내려준다', async () => {
      for (const path of ['/actuator/health', '/actuator/health/liveness', '/actuator/health/readiness']) {
        const res = await http().get(path).expect(200);
        expect(res.body).toEqual({ status: 'UP' });
      }
    });

    it('readiness 는 등록된 의존성이 실패하면 503 DOWN, liveness 는 영향받지 않는다', async () => {
      const failing = await createTestApp();
      try {
        failing.health.register('db', async () => {
          throw new Error('connection refused');
        });
        const readiness = await request(failing.app.getHttpServer()).get('/actuator/health/readiness').expect(503);
        expect(readiness.body).toEqual({ status: 'DOWN' });
        await request(failing.app.getHttpServer()).get('/actuator/health/liveness').expect(200);
      } finally {
        await failing.app.close();
      }
    });
  });

  describe('Swagger', () => {
    it('prod/test 프로필에서는 노출하지 않는다', async () => {
      await http().get('/api-docs').expect(404);
      await http().get('/swagger-ui').expect(404);
    });

    it('local 프로필에서는 노출한다', async () => {
      const local = await createTestApp({ APP_PROFILE: 'local' });
      try {
        const res = await request(local.app.getHttpServer()).get('/api-docs').expect(200);
        expect(res.body.info.title).toBe('PMS API Documentation');
        expect(Object.keys(res.body.paths)).not.toContain('/actuator/health');
      } finally {
        await local.app.close();
      }
    });
  });
});
