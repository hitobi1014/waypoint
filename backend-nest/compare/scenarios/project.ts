import type { Context } from '../context.ts';

/** 프로젝트, 마일스톤: 생성/조회/수정/삭제, 검증 에러, 소프트 삭제 */
export async function project(c: Context): Promise<void> {
  const created = await c.post(
    '프로젝트 생성',
    '/api/projects',
    {
      name: '비교 프로젝트',
      description: '설명',
      startDate: '2026-01-01',
      dueDate: '2026-12-31',
      repoUrl: 'https://github.com/a/b',
      repoOwner: 'a',
      repoName: 'b',
    },
    { expect: 201 },
  );
  const id = created.data.id;
  await c.post('프로젝트 생성(최소)', '/api/projects', { name: '최소' }, { expect: 201 });
  await c.post('프로젝트 이름 공백뿐', '/api/projects', { name: '   ' });
  await c.post('프로젝트 이름 누락', '/api/projects', {});
  await c.post('프로젝트 이름 256자', '/api/projects', { name: 'a'.repeat(256) });
  await c.post('프로젝트 시작일>종료일', '/api/projects', {
    name: 'x',
    startDate: '2026-02-01',
    dueDate: '2026-01-01',
  });
  await c.post('프로젝트 날짜에 시각', '/api/projects', { name: 'x', startDate: '2026-01-01T00:00:00Z' });
  await c.post('프로젝트 잘못된 status', '/api/projects', { name: 'x', status: 'NOPE' });
  await c.post('프로젝트 깨진 JSON', '/api/projects', undefined, { raw: '{"name":' });
  await c.get('프로젝트 목록', '/api/projects', { expect: 200 });
  await c.get('프로젝트 단건', `/api/projects/${id}`, { expect: 200 });
  await c.get('프로젝트 없음', '/api/projects/99999', { expect: 404 });
  await c.get('프로젝트 ID 문자', '/api/projects/abc');
  await c.patch(
    '프로젝트 수정(전체 교체)',
    `/api/projects/${id}`,
    { name: '수정됨', status: 'ACTIVE' },
    { expect: 200 },
  );
  await c.get('수정 후 단건', `/api/projects/${id}`);
  await c.patch('프로젝트 수정 status 누락', `/api/projects/${id}`, { name: '수정됨' });
  await c.patch('프로젝트 수정 이름 빈 문자열', `/api/projects/${id}`, { name: '', status: 'ACTIVE' });
  await c.patch('프로젝트 수정 없는 ID', '/api/projects/99999', { name: 'x', status: 'ACTIVE' });

  const milestone = await c.post(
    '마일스톤 생성',
    '/api/milestones',
    {
      projectId: id,
      title: '1차',
      description: 'd',
      startDate: '2026-01-01',
      dueDate: '2026-03-01',
    },
    { expect: 201 },
  );
  const milestoneId = milestone.data.id;
  await c.post('마일스톤 생성(최소)', '/api/milestones', { projectId: id, title: '2차' }, { expect: 201 });
  await c.post('마일스톤 제목 누락', '/api/milestones', { projectId: id });
  await c.post('마일스톤 프로젝트 없음', '/api/milestones', { projectId: 99999, title: 'x' });
  await c.post('마일스톤 projectId 0', '/api/milestones', { projectId: 0, title: 'x' });
  await c.post('마일스톤 날짜 역전', '/api/milestones', {
    projectId: id,
    title: 'x',
    startDate: '2026-02-01',
    dueDate: '2026-01-01',
  });
  await c.get('마일스톤 목록', `/api/milestones?projectId=${id}`, { expect: 200 });
  await c.get('마일스톤 목록 projectId 누락', '/api/milestones');
  await c.patch(
    '마일스톤 수정',
    `/api/milestones/${milestoneId}`,
    { title: '1차 수정', status: 'IN_PROGRESS' },
    { expect: 200 },
  );
  await c.patch('마일스톤 수정 status 잘못', `/api/milestones/${milestoneId}`, { title: 'x', status: 'NOPE' });
  await c.get('마일스톤 목록(수정 후)', `/api/milestones?projectId=${id}`, { allow: ['MILESTONE_ORDER'] });
  await c.delete('마일스톤 삭제', `/api/milestones/${milestoneId}`, { expect: 204 });
  await c.delete('마일스톤 재삭제', `/api/milestones/${milestoneId}`);
  await c.get('마일스톤 목록(삭제 후)', `/api/milestones?projectId=${id}`);

  await c.delete('프로젝트 삭제', `/api/projects/${id}`, { expect: 204 });
  await c.get('삭제된 프로젝트 단건', `/api/projects/${id}`);
  await c.get('프로젝트 목록(삭제 후)', '/api/projects');
  await c.get('삭제된 프로젝트의 마일스톤 목록', `/api/milestones?projectId=${id}`, {
    allow: ['DELETED_PROJECT_MILESTONES'],
  });
  await c.post('삭제된 프로젝트에 마일스톤', '/api/milestones', { projectId: id, title: 'x' });
  await c.delete('프로젝트 재삭제', `/api/projects/${id}`);
}
