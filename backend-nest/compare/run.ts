import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Context, type StepResult } from './context.ts';
import {
  DB_URLS,
  migrateNestDatabase,
  PORTS,
  startDatabase,
  startKotlin,
  startNest,
  stopAll,
  TEST_ACCOUNT,
} from './infra.ts';
import { KNOWN_DIFFERENCES } from './known-differences.ts';
import { NORMALIZATION_RULES } from './normalize.ts';
import { auth } from './scenarios/auth.ts';
import { document } from './scenarios/document.ts';
import { playerBoundaries, playerFlow } from './scenarios/player.ts';
import { project } from './scenarios/project.ts';
import { ticket } from './scenarios/ticket.ts';
import { Target } from './target.ts';

/**
 * Kotlin 서버와 Nest 서버에 같은 HTTP 시나리오를 보내 응답을 비교한다 (이슈 #44).
 *   pnpm compare            서버와 DB 를 직접 띄우고 비교한 뒤 정리한다
 * 두 서버는 각자 빈 DB 를 쓰고, 날짜 경계는 SQL 로 과거 시각을 넣어 만든다 (README 참고).
 */
const SCENARIOS: Array<[string, (c: Context) => Promise<void>]> = [
  ['auth', auth],
  ['project', project],
  ['ticket', ticket],
  ['document', document],
  ['player-flow', playerFlow],
  ['player-boundaries', playerBoundaries],
];

/** 서울 자정 앞뒤에 실행하면 "지금"을 기준으로 한 결과가 두 서버에서 갈릴 수 있어 막는다 */
function assertNotNearSeoulMidnight(): void {
  const seoul = new Date(Date.now() + 9 * 3_600_000);
  const secondsOfDay = seoul.getUTCHours() * 3600 + seoul.getUTCMinutes() * 60 + seoul.getUTCSeconds();
  const margin = 5 * 60;
  if (secondsOfDay < margin || secondsOfDay > 86_400 - margin) {
    throw new Error('서울 자정 전후 5분에는 실행하지 않습니다. 날짜 기준 결과가 두 서버에서 갈릴 수 있습니다.');
  }
}

async function main(): Promise<number> {
  assertNotNearSeoulMidnight();
  console.log('DB 준비');
  await startDatabase();
  await migrateNestDatabase();
  console.log('Kotlin 서버 기동 (빌드 포함)');
  await startKotlin();
  console.log('Nest 서버 기동');
  await startNest();

  const kotlin = new Target('kotlin', `http://localhost:${PORTS.kotlin}`, DB_URLS.kotlin);
  const nest = new Target('nest', `http://localhost:${PORTS.nest}`, DB_URLS.nest);
  const context = new Context(kotlin, nest, TEST_ACCOUNT);
  const only = process.argv.slice(2);
  try {
    await context.login();
    for (const [name, scenario] of SCENARIOS) {
      if (only.length > 0 && !only.includes(name)) continue;
      context.setScenario(name);
      await context.reset();
      try {
        await scenario(context);
      } catch (error) {
        context.scenarioErrors.push(`[${name}] 시나리오 중단: ${(error as Error).stack ?? error}`);
      }
      console.log(`  ${name}: ${context.results.filter((r) => r.scenario === name).length}단계`);
    }
  } finally {
    await kotlin.close();
    await nest.close();
  }
  return report(context);
}

function report(context: Context): number {
  const different = context.results.filter((r) => r.differences.length > 0);
  const lines: string[] = [
    '# Kotlin / Nest 응답 비교 리포트',
    '',
    `- 실행: ${new Date().toISOString()}`,
    `- 단계: ${context.results.length}, 설명되지 않은 차이가 있는 단계: ${different.length}, 시나리오 오류: ${context.scenarioErrors.length}`,
    '',
    '## 정규화 규칙',
    ...NORMALIZATION_RULES.map((rule) => `- ${rule}`),
    '',
    '## 허용한 차이 (known-differences.ts, README 근거)',
    ...KNOWN_DIFFERENCES.map((rule) => {
      const count = context.results.reduce((n, r) => n + r.allowed.filter((a) => a.ruleId === rule.id).length, 0);
      return `- \`${rule.id}\` (${count}건, ${rule.global ? '전역' : '단계 지정'}): ${rule.reason}`;
    }),
    '',
  ];
  if (context.scenarioErrors.length > 0) {
    lines.push(
      '## 시나리오 오류 (시나리오가 의도대로 흐르지 않음)',
      ...context.scenarioErrors.map((e) => `- ${e}`),
      '',
    );
  }
  lines.push('## 설명되지 않은 차이', '');
  if (different.length === 0) lines.push('차이 없음', '');
  for (const result of different) lines.push(...describe(result));
  const text = lines.join('\n');
  const dir = join(import.meta.dirname, 'report');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'latest.md'), text);
  // 모든 단계의 요청과 양쪽 응답 원문 (무엇을 비교했는지 확인용)
  writeFileSync(join(dir, 'latest.json'), JSON.stringify(context.results, null, 1));
  console.log(
    `\n단계 ${context.results.length}, 차이 ${different.length}, 시나리오 오류 ${context.scenarioErrors.length}`,
  );
  for (const result of different.slice(0, 30)) {
    console.log(
      `  [${result.scenario}] ${result.label}: ${result.differences
        .slice(0, 3)
        .map((d) => d.path)
        .join(', ')}`,
    );
  }
  console.log(`리포트: ${join(dir, 'latest.md')}`);
  return different.length + context.scenarioErrors.length === 0 ? 0 : 1;
}

function describe(result: StepResult): string[] {
  const clip = (value: unknown) => JSON.stringify(value)?.slice(0, 300);
  return [
    `### [${result.scenario}] ${result.label}`,
    `요청: \`${result.request}\``,
    `상태: Kotlin ${result.kotlin.status} / Nest ${result.nest.status}`,
    ...result.differences
      .slice(0, 20)
      .map((d) => `- \`${d.path}\`: Kotlin \`${clip(d.kotlin)}\` / Nest \`${clip(d.nest)}\``),
    '',
  ];
}

let code = 1;
try {
  code = await main();
} catch (error) {
  console.error(error);
} finally {
  stopAll();
}
process.exit(code);
