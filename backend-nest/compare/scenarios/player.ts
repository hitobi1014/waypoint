import type { Context } from '../context.ts';

const readAll = async (c: Context, tag: string) => {
  await c.get(`${tag}: stats`, '/api/player/stats', { expect: 200 });
  await c.get(`${tag}: achievements`, '/api/player/achievements', { expect: 200 });
  await c.get(`${tag}: quests`, '/api/player/quests', { expect: 200 });
  await c.get(`${tag}: weekly`, '/api/player/weekly', { expect: 200 });
  await c.get(`${tag}: exp-events`, '/api/player/exp-events?limit=50', { expect: 200 });
  await c.get(`${tag}: activity`, '/api/player/activity?weeks=4', { expect: 200 });
};

const ticket = async (c: Context, projectId: number, title: string, extra: Record<string, unknown> = {}) =>
  (
    await c.post(
      `티켓 ${title}`,
      '/api/tickets',
      { projectId, title, status: 'TODO', priority: 'MEDIUM', ...extra },
      { expect: 201 },
    )
  ).data.id as number;
const done = (c: Context, id: number) =>
  c.patch(`완료 ${id}`, `/api/tickets/${id}/status`, { status: 'DONE' }, { expect: 204 });

/** 게임화 전체 흐름: EXP, 레벨업, 연속, 업적, 착용, 퀘스트, 주간 기록, 회수 */
export async function playerFlow(c: Context): Promise<void> {
  await readAll(c, '초기');
  await c.get('activity weeks 0', '/api/player/activity?weeks=0');
  await c.get('activity weeks 54', '/api/player/activity?weeks=54');
  await c.get('exp-events limit 0', '/api/player/exp-events?limit=0');
  await c.get('exp-events limit 51', '/api/player/exp-events?limit=51');
  await c.get('weekly weeks 13', '/api/player/weekly?weeks=13');

  const project = (await c.post('프로젝트', '/api/projects', { name: 'G' }, { expect: 201 })).data.id;
  const milestone = (await c.post('마일스톤', '/api/milestones', { projectId: project, title: 'M' }, { expect: 201 }))
    .data.id;

  const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  const ids: number[] = [];
  for (let i = 0; i < 14; i++) {
    ids.push(
      await ticket(c, project, `t${i}`, {
        priority: priorities[i % 4],
        dueDate: i % 2 === 0 ? '2099-01-01' : '2000-01-01',
        milestoneId: i < 3 ? milestone : undefined,
      }),
    );
  }
  const parent = ids[0];
  const sub = await ticket(c, project, 'sub', { parentTicketId: parent, priority: 'LOW' });

  await done(c, ids[0]);
  await readAll(c, '1건 완료');
  await done(c, sub);
  await done(c, ids[0]); // 같은 상태 재요청
  await c.patch('완료 재오픈', `/api/tickets/${ids[0]}/status`, { status: 'IN_PROGRESS' }, { expect: 204 });
  await c.get('재오픈 후 stats', '/api/player/stats');
  await done(c, ids[0]);
  for (const id of ids.slice(1)) await done(c, id);

  // 완료를 하루씩 과거로 옮겨 연속 달성을 만든다 (두 DB 에 같은 SQL)
  await c.sqlBoth(
    `UPDATE exp_events e SET awarded_at = now() - (r.n * interval '1 day')
       FROM (SELECT id, row_number() OVER (ORDER BY id) - 1 AS n FROM exp_events WHERE source_type = 'TICKET') r
      WHERE e.id = r.id`,
  );
  await readAll(c, '14일 연속');
  const stats = await c.get('stats(알림 확인용)', '/api/player/stats');
  const unseen: Array<{ code: string }> = (stats.kotlin.body as any)?.data?.unseenAchievements ?? [];
  await c.post(
    '업적 ack',
    '/api/player/achievements/ack',
    { codes: unseen.map((a) => a.code).slice(0, 2) },
    { expect: 204 },
  );
  await c.post('업적 ack(빈 배열)', '/api/player/achievements/ack', { codes: [] }, { expect: 204 });
  await c.post('업적 ack(모르는 code)', '/api/player/achievements/ack', { codes: ['NOPE'] }, { expect: 204 });
  await c.post('업적 ack 본문 누락', '/api/player/achievements/ack', {});
  await c.get('ack 후 stats', '/api/player/stats');

  const level = (stats.kotlin.body as any)?.data?.unseenLevelUp?.toLevel as number | undefined;
  if (level) {
    await c.post('레벨업 ack(현재 레벨 초과)', '/api/player/level-up/ack', { level: level + 5 });
    await c.post('레벨업 ack', '/api/player/level-up/ack', { level }, { expect: 204 });
    await c.post('레벨업 ack(재요청)', '/api/player/level-up/ack', { level }, { expect: 204 });
  }
  await c.post('레벨업 ack 본문 누락', '/api/player/level-up/ack', {});
  await c.get('레벨업 ack 후 stats', '/api/player/stats');

  await c.put('착용(미획득 아이템)', '/api/player/equipment', { hand: 'STAFF' });
  await c.put('착용(알 수 없는 아이템)', '/api/player/equipment', { hand: 'CROWN' });
  await c.put('착용(미획득 칭호)', '/api/player/equipment', { titleCode: 'NIGHT_OWL' });
  const earned = ((await c.get('도감', '/api/player/achievements')).data as any[]).filter((a) => a.earnedAt);
  const title = earned.find((a) => a.reward?.type === 'TITLE');
  const item = earned.find((a) => a.reward?.type === 'ITEM');
  const equipment: Record<string, unknown> = {};
  if (title) equipment.titleCode = title.code;
  if (item) {
    const slot = {
      RIBBON: 'head',
      WIZARD_HAT: 'head',
      HEADPHONE: 'head',
      GLASSES: 'face',
      SWORD: 'hand',
      STAFF: 'hand',
    }[item.reward.itemCode as string];
    if (slot) equipment[slot] = item.reward.itemCode;
  }
  await c.put('착용', '/api/player/equipment', equipment, { expect: 200 });
  await c.get('착용 후 stats', '/api/player/stats');
  await c.put('착용 해제(전체 교체)', '/api/player/equipment', {}, { expect: 200 });

  await c.patch('설정', '/api/player/settings', { mascotName: '고양이', effectsEnabled: false }, { expect: 200 });
  await c.patch('설정(부분)', '/api/player/settings', { effectsEnabled: true }, { expect: 200 });
  await c.patch('설정 이름 길이 초과', '/api/player/settings', { mascotName: 'a'.repeat(100) });

  const quests = await c.get('이번 주 퀘스트', '/api/player/quests');
  const questUnseen = (((await c.get('stats(퀘스트 알림)', '/api/player/stats')).kotlin.body as any)?.data
    ?.unseenQuests ?? []) as Array<{ id: number }>;
  await c.post('퀘스트 ack', '/api/player/quests/ack', { ids: questUnseen.map((q) => q.id) }, { expect: 204 });
  await c.post('퀘스트 ack(없는 id)', '/api/player/quests/ack', { ids: [999999] }, { expect: 204 });
  await c.post('퀘스트 ack 본문 누락', '/api/player/quests/ack', {});
  void quests;
  await readAll(c, '퀘스트 ack 후');

  // 마일스톤 완료와 회수
  await c.patch('마일스톤 완료', `/api/milestones/${milestone}`, { title: 'M', status: 'DONE' }, { expect: 200 });
  await c.get('마일스톤 완료 후 exp-events', '/api/player/exp-events?limit=50');
  await c.patch(
    '마일스톤 재오픈',
    `/api/milestones/${milestone}`,
    { title: 'M', status: 'IN_PROGRESS' },
    { expect: 200 },
  );
  for (const id of ids.slice(0, 5))
    await c.patch(`완료 취소 ${id}`, `/api/tickets/${id}/status`, { status: 'TODO' }, { expect: 204 });
  await readAll(c, '회수 후');
  await c.delete('완료 티켓 삭제', `/api/tickets/${ids[7]}`, { expect: 204 });
  await readAll(c, '삭제 후');
}

/** 날짜, 시간대 경계: 서울 자정, 월요일 경계, 심야(05:00), 주말, 지난주 퀘스트, 출시 주 */
export async function playerBoundaries(c: Context): Promise<void> {
  const project = (await c.post('프로젝트', '/api/projects', { name: 'B' }, { expect: 201 })).data.id;
  const ids: number[] = [];
  for (let i = 0; i < 8; i++)
    ids.push(await ticket(c, project, `b${i}`, { priority: i % 2 ? 'HIGH' : 'LOW', dueDate: '2099-01-01' }));
  for (const id of ids) await done(c, id);

  // 서울 기준 이번 주 월요일 00:00 (SQL 이 계산해서 두 DB 가 같은 값을 쓴다)
  const monday = `date_trunc('week', now() AT TIME ZONE 'Asia/Seoul')`;
  const at = (expr: string) => `((${expr}) AT TIME ZONE 'Asia/Seoul')`;
  const moments = [
    at(`${monday} - interval '2 days' + time '04:59:59'`), // 지난주 토 04:59:59 (심야, 주말)
    at(`${monday} - interval '2 days' + time '05:00:00'`), // 지난주 토 05:00:00 (심야 아님)
    at(`${monday} - interval '1 second'`), //                 지난주 일 23:59:59
    at(`${monday}`), //                                       이번 주 월 00:00:00
    at(`${monday} + interval '1 second'`),
    at(`${monday} - interval '7 days'`), //                   지난주 월 00:00:00
    at(`${monday} - interval '8 days' + interval '1 second'`), // 지지난주 일 23:59:59
    at(`${monday} - interval '7 days' + interval '23 hours 59 minutes 59 seconds'`),
  ];
  for (const [i, moment] of moments.entries()) {
    await c.sqlBoth(
      `UPDATE exp_events SET awarded_at = ${moment} WHERE id = (SELECT id FROM exp_events WHERE source_type = 'TICKET' ORDER BY id OFFSET $1 LIMIT 1)`,
      [i],
    );
  }
  // 출시 기록을 지난주 이전으로 돌려 지난주 퀘스트가 지급 대상이 되게 한다
  await c.sqlBoth(`UPDATE feature_launches SET launched_at = now() - interval '60 days'`);
  const doc = (
    await c.post('문서', '/api/documents', { projectId: project, title: 'd', content: 'c' }, { expect: 201 })
  ).data.id;
  await c.sqlBoth(`UPDATE documents SET created_at = ${at(`${monday} - interval '1 second'`)} WHERE id = $1`, [doc]);

  await c.get('경계 stats', '/api/player/stats', { expect: 200 });
  await c.get('경계 achievements', '/api/player/achievements');
  await c.get('경계 quests', '/api/player/quests');
  await c.get('경계 weekly', '/api/player/weekly?weeks=4');
  await c.get('경계 activity', '/api/player/activity?weeks=4');
  await c.get('경계 exp-events', '/api/player/exp-events?limit=50');

  // 출시 기록이 없을 때
  await c.sqlBoth('DELETE FROM feature_launches');
  await c.sqlBoth('DELETE FROM user_quests');
  await c.sqlBoth(`DELETE FROM exp_events WHERE source_type = 'QUEST'`);
  await c.get('출시 기록 없음 quests', '/api/player/quests');
  await c.get('출시 기록 없음 stats', '/api/player/stats');
  // 출시 주가 이번 주면 지난주는 지급하지 않는다
  await c.sqlBoth(`INSERT INTO feature_launches (feature, launched_at) VALUES ('WEEKLY_QUEST', now())`);
  await c.get('이번 주 출시 stats', '/api/player/stats');
  await c.get('이번 주 출시 weekly', '/api/player/weekly?weeks=12');
}
