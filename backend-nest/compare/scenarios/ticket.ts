import type { Context } from '../context.ts';

/** 티켓, 서브태스크, 라벨, 활동 로그 */
export async function ticket(c: Context): Promise<void> {
  const project = (await c.post('프로젝트', '/api/projects', { name: 'T' }, { expect: 201 })).data.id;
  const milestone = (await c.post('마일스톤', '/api/milestones', { projectId: project, title: 'M' }, { expect: 201 }))
    .data.id;
  const bug = (
    await c.post('라벨 생성', '/api/labels', { name: 'bug', color: '#ff0000', description: '버그' }, { expect: 201 })
  ).data.id;
  const feature = (await c.post('라벨 생성2', '/api/labels', { name: 'feature', color: '#00FF00' }, { expect: 201 }))
    .data.id;
  await c.post('라벨 색상 형식', '/api/labels', { name: 'x', color: 'red' });
  await c.post('라벨 이름 중복', '/api/labels', { name: 'bug', color: '#ffffff' });
  await c.post('라벨 이름 대소문자만 다름', '/api/labels', { name: 'BUG', color: '#ffffff' });
  await c.get('라벨 목록', '/api/labels', { expect: 200 });
  await c.patch('라벨 수정', `/api/labels/${feature}`, { name: 'feat', color: '#0000ff' }, { expect: 200 });
  await c.patch('라벨 수정 중복', `/api/labels/${feature}`, { name: 'bug', color: '#0000ff' });
  await c.patch('라벨 없음', '/api/labels/99999', { name: 'x', color: '#0000ff' });

  const main = (
    await c.post(
      '티켓 생성',
      '/api/tickets',
      {
        projectId: project,
        milestoneId: milestone,
        title: '메인',
        description: '설명',
        status: 'TODO',
        priority: 'HIGH',
        dueDate: '2026-12-31',
        estimatedHours: 2.5,
        externalRef: 'GH-1',
        labelIds: [bug, feature],
      },
      { expect: 201 },
    )
  ).data.id;
  await c.post(
    '티켓 생성(최소)',
    '/api/tickets',
    { projectId: project, title: '최소', status: 'BACKLOG', priority: 'LOW' },
    { expect: 201 },
  );
  await c.post('티켓 제목 누락', '/api/tickets', { projectId: project, status: 'TODO', priority: 'LOW' });
  await c.post('티켓 status 잘못', '/api/tickets', { projectId: project, title: 'x', status: 'NOPE', priority: 'LOW' });
  await c.post('티켓 estimatedHours 음수', '/api/tickets', {
    projectId: project,
    title: 'x',
    status: 'TODO',
    priority: 'LOW',
    estimatedHours: -1,
  });
  await c.post('티켓 estimatedHours 소수 3자리', '/api/tickets', {
    projectId: project,
    title: 'x',
    status: 'TODO',
    priority: 'LOW',
    estimatedHours: 1.234,
  });
  await c.post('티켓 없는 프로젝트', '/api/tickets', { projectId: 99999, title: 'x', status: 'TODO', priority: 'LOW' });
  await c.post('티켓 없는 마일스톤', '/api/tickets', {
    projectId: project,
    milestoneId: 99999,
    title: 'x',
    status: 'TODO',
    priority: 'LOW',
  });
  await c.post('티켓 없는 라벨', '/api/tickets', {
    projectId: project,
    title: 'x',
    status: 'TODO',
    priority: 'LOW',
    labelIds: [99999],
  });

  const sub = (
    await c.post(
      '서브태스크 생성',
      '/api/tickets',
      {
        projectId: project,
        title: '서브',
        status: 'TODO',
        priority: 'MEDIUM',
        parentTicketId: main,
      },
      { expect: 201 },
    )
  ).data.id;
  await c.post('서브의 서브(2depth)', '/api/tickets', {
    projectId: project,
    title: 'x',
    status: 'TODO',
    priority: 'LOW',
    parentTicketId: sub,
  });
  await c.post('없는 부모', '/api/tickets', {
    projectId: project,
    title: 'x',
    status: 'TODO',
    priority: 'LOW',
    parentTicketId: 99999,
  });

  await c.get('티켓 목록', `/api/tickets?projectId=${project}`, { expect: 200 });
  await c.get('티켓 목록(서브 포함)', `/api/tickets?projectId=${project}&includeSubtasks=true`);
  await c.get('티켓 목록(기간)', `/api/tickets?projectId=${project}&dueDateFrom=2026-12-01&dueDateTo=2026-12-31`);
  await c.get('티켓 목록 날짜 형식 오류', `/api/tickets?projectId=${project}&dueDateFrom=2026-12-01T00:00:00Z`);
  await c.get('티켓 목록 projectId 문자', '/api/tickets?projectId=abc');
  await c.get('티켓 단건', `/api/tickets/${main}`, { expect: 200 });
  await c.get('서브태스크 단건', `/api/tickets/${sub}`);
  await c.get('티켓 없음', '/api/tickets/99999');

  await c.patch(
    '티켓 수정',
    `/api/tickets/${main}`,
    {
      title: '메인 수정',
      status: 'IN_PROGRESS',
      priority: 'URGENT',
      labelIds: [bug],
    },
    { expect: 200, allow: ['POSITION_ON_UPDATE'] },
  );
  // 이 티켓의 position 이 달라진 채로 이어지므로 이후 단계에서도 허용한다
  c.allowForScenario('POSITION_ON_UPDATE');
  await c.get('수정 후 단건(생략 필드 삭제 확인)', `/api/tickets/${main}`);
  await c.patch('상태 변경', `/api/tickets/${main}/status`, { status: 'REVIEW' }, { expect: 204 });
  await c.patch('상태 잘못', `/api/tickets/${main}/status`, { status: 'NOPE' });
  await c.patch('마감일 변경', `/api/tickets/${main}/due-date`, { dueDate: '2027-01-05' }, { expect: 204 });
  await c.patch('마감일 삭제', `/api/tickets/${main}/due-date`, { dueDate: null }, { expect: 204 });
  await c.patch('마감일 키 누락', `/api/tickets/${main}/due-date`, {});
  await c.patch('마감일 형식 오류', `/api/tickets/${main}/due-date`, { dueDate: '2027/01/05' });
  await c.get('활동 로그 포함 단건', `/api/tickets/${main}`);

  await c.delete('라벨 삭제(사용 중)', `/api/labels/${bug}`);
  await c.get('라벨 삭제 후 티켓', `/api/tickets/${main}`);
  await c.delete('서브태스크 삭제', `/api/tickets/${sub}`, { expect: 204 });
  await c.delete('티켓 삭제(서브 없음)', `/api/tickets/${main}`, { expect: 204 });
  await c.delete('티켓 재삭제', `/api/tickets/${main}`);
  await c.get('티켓 목록(삭제 후)', `/api/tickets?projectId=${project}&includeSubtasks=true`);
}
