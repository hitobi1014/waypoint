import type { Context } from '../context.ts';

/** 문서, 기술스택 */
export async function document(c: Context): Promise<void> {
  const project = (await c.post('프로젝트', '/api/projects', { name: 'D' }, { expect: 201 })).data.id;
  const other = (await c.post('프로젝트2', '/api/projects', { name: 'E' }, { expect: 201 })).data.id;
  const milestone = (await c.post('마일스톤', '/api/milestones', { projectId: project, title: 'M' }, { expect: 201 }))
    .data.id;
  const label = (await c.post('라벨', '/api/labels', { name: 'doc', color: '#123456' }, { expect: 201 })).data.id;

  const doc = (
    await c.post(
      '문서 생성',
      '/api/documents',
      {
        projectId: project,
        title: '문서1',
        content: '# 본문',
        milestoneId: milestone,
        labelIds: [label],
      },
      { expect: 201 },
    )
  ).data;
  await c.post(
    '문서 생성(최소)',
    '/api/documents',
    { projectId: project, title: '문서2', content: '' },
    { expect: 201 },
  );
  await c.post('문서 제목 공백', '/api/documents', { projectId: project, title: ' ', content: 'x' });
  await c.post('문서 본문 누락', '/api/documents', { projectId: project, title: 'x' });
  await c.post('문서 없는 프로젝트', '/api/documents', { projectId: 99999, title: 'x', content: 'x' });
  await c.post('문서 다른 프로젝트의 마일스톤', '/api/documents', {
    projectId: other,
    title: 'x',
    content: 'x',
    milestoneId: milestone,
  });
  await c.get('문서 목록', `/api/documents?projectId=${project}`, { expect: 200 });
  await c.get('문서 목록(마일스톤)', `/api/documents?projectId=${project}&milestoneId=${milestone}`);
  await c.get('문서 단건', `/api/documents/${doc.id}`, { expect: 200 });
  await c.get('문서 없음', '/api/documents/99999');
  await c.patch(
    '문서 수정',
    `/api/documents/${doc.id}`,
    { title: '문서1 수정', content: '수정', version: doc.version },
    { expect: 200 },
  );
  await c.patch('문서 수정(낡은 version)', `/api/documents/${doc.id}`, {
    title: 'x',
    content: 'x',
    version: doc.version,
  });
  await c.patch('문서 수정 version 누락', `/api/documents/${doc.id}`, { title: 'x', content: 'x' });
  await c.put('핀 고정', `/api/documents/${doc.id}/pin`, undefined, { expect: 200 });
  await c.get('핀 후 목록', `/api/documents?projectId=${project}`);
  await c.delete('핀 해제', `/api/documents/${doc.id}/pin`);
  await c.delete('문서 삭제', `/api/documents/${doc.id}`, { expect: 204 });
  await c.get('삭제된 문서', `/api/documents/${doc.id}`);
  await c.patch('문서 복구', `/api/documents/${doc.id}/restore`, undefined, { expect: 200 });
  await c.get('복구 후 목록', `/api/documents?projectId=${project}`);

  // 기술스택
  const react = (
    await c.post(
      '스택 생성',
      '/api/tech-stacks',
      { projectId: project, category: 'FRONTEND', name: ' React ', version: '19', description: 'UI' },
      { expect: 201 },
    )
  ).data.id;
  await c.post(
    '스택 생성(분류 순서 확인용)',
    '/api/tech-stacks',
    { projectId: project, category: 'LANGUAGE', name: 'Kotlin', version: '', description: '' },
    { expect: 201 },
  );
  await c.post(
    '스택 생성2',
    '/api/tech-stacks',
    { projectId: project, category: 'DATABASE', name: 'PostgreSQL', version: null, description: null },
    { expect: 201 },
  );
  await c.post('스택 중복(대소문자)', '/api/tech-stacks', {
    projectId: project,
    category: 'TOOL',
    name: 'react',
    version: null,
    description: null,
  });
  await c.post('스택 중복(공백)', '/api/tech-stacks', {
    projectId: project,
    category: 'TOOL',
    name: '  REACT',
    version: null,
    description: null,
  });
  await c.post('스택 이름 공백뿐', '/api/tech-stacks', {
    projectId: project,
    category: 'TOOL',
    name: '  ',
    version: null,
    description: null,
  });
  await c.post('스택 분류 잘못', '/api/tech-stacks', {
    projectId: project,
    category: 'NOPE',
    name: 'x',
    version: null,
    description: null,
  });
  await c.post('스택 없는 프로젝트', '/api/tech-stacks', {
    projectId: 99999,
    category: 'TOOL',
    name: 'x',
    version: null,
    description: null,
  });
  await c.get('스택 목록', `/api/tech-stacks?projectId=${project}`, { expect: 200 });
  await c.patch(
    '스택 대소문자만 수정',
    `/api/tech-stacks/${react}`,
    { category: 'FRONTEND', name: 'react', version: '19', description: null },
    { expect: 200 },
  );
  await c.patch('스택 수정 중복', `/api/tech-stacks/${react}`, {
    category: 'FRONTEND',
    name: 'kotlin',
    version: null,
    description: null,
  });
  await c.patch('스택 없음', '/api/tech-stacks/99999', {
    category: 'TOOL',
    name: 'x',
    version: null,
    description: null,
  });
  await c.post(
    '다른 프로젝트 스택',
    '/api/tech-stacks',
    { projectId: other, category: 'TOOL', name: 'React_Native', version: null, description: null },
    { expect: 201 },
  );
  await c.post(
    '와일드카드 후보',
    '/api/tech-stacks',
    { projectId: other, category: 'TOOL', name: '100%_Pure', version: null, description: null },
    { expect: 201 },
  );
  await c.get('자동완성', `/api/tech-stacks/suggestions?projectId=${project}&query=re`, { expect: 200 });
  await c.get('자동완성(빈 query)', `/api/tech-stacks/suggestions?projectId=${project}&query=`);
  await c.get('자동완성(%)', `/api/tech-stacks/suggestions?projectId=${project}&query=%25`);
  await c.get('자동완성(_)', `/api/tech-stacks/suggestions?projectId=${project}&query=_`);
  await c.get('자동완성 projectId 누락', '/api/tech-stacks/suggestions?query=re');
  await c.delete('스택 삭제', `/api/tech-stacks/${react}`, { expect: 204 });
  await c.delete('스택 재삭제', `/api/tech-stacks/${react}`);
  await c.delete('프로젝트 삭제', `/api/projects/${project}`, { expect: 204 });
  await c.get('삭제된 프로젝트의 스택', `/api/tech-stacks?projectId=${project}`);
  await c.get('삭제된 프로젝트의 문서', `/api/documents?projectId=${project}`);
}
