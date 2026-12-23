import type { Context } from '../context.ts';

/** 인증: 미인증, CSRF, 로그아웃. 로그인은 하네스가 이미 했으므로 여기서 다시 한다 */
export async function auth(c: Context): Promise<void> {
  await c.get('me', '/api/auth/me', { expect: 200 });
  await c.get('헬스', '/actuator/health');
  await c.post('CSRF 토큰 없이 변경', '/api/projects', { name: 'x' }, { csrf: false });
  await c.get('존재하지 않는 경로', '/api/nope');

  c.logout();
  await c.get('로그아웃 상태 me', '/api/auth/me');
  await c.get('로그아웃 상태 프로젝트', '/api/projects');
  await c.get('로그아웃 상태 player', '/api/player/stats');
  await c.post('로그아웃 상태 변경', '/api/projects', { name: 'x' });

  await c.login();
  await c.get('재로그인 me', '/api/auth/me', { expect: 200 });
  await c.post('테스트 로그인 비밀번호 틀림', '/api/auth/test-login', { username: 'nobody', password: 'wrong' });
  await c.post('테스트 로그인 본문 누락', '/api/auth/test-login', {});
  await c.post('로그아웃', '/api/auth/logout', undefined, { expect: 204 });
  await c.get('로그아웃 후 me', '/api/auth/me');
  await c.login();
}
