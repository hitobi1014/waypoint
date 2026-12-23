import { diff, type Difference } from './diff.ts';
import { KNOWN_DIFFERENCES } from './known-differences.ts';
import { normalize } from './normalize.ts';
import type { Method, Reply, Target } from './target.ts';

export interface StepResult {
  scenario: string;
  label: string;
  request: string;
  /** 설명되지 않은 차이 */
  differences: Difference[];
  /** 허용 목록(known-differences.ts)에 해당하는 차이 */
  allowed: Array<Difference & { ruleId: string }>;
  kotlin: Reply;
  nest: Reply;
}

export interface Pair {
  kotlin: Reply;
  nest: Reply;
  /** 응답 본문의 `data` (Kotlin 기준. 둘이 같다면 Nest 도 같다) */
  data: any;
}

export interface StepOptions {
  body?: unknown;
  /** false 이면 CSRF 헤더를 붙이지 않는다 */
  csrf?: boolean;
  /** JSON 이 아닌 원문 본문 */
  raw?: string;
  /** 상태 코드를 기대한다. 다르면 시나리오 오류로 보고한다 (비교와 별개로 시나리오가 의도대로 흘렀는지 확인) */
  expect?: number;
  /** 이 단계에서만 허용할 차이 규칙 id (known-differences.ts) */
  allow?: string[];
}

/** 시나리오가 쓰는 도구. 모든 단계는 두 서버에 똑같이 보내고 정규화한 응답을 비교한다 */
export class Context {
  readonly results: StepResult[] = [];
  /** 시나리오가 의도대로 흐르지 않은 경우 (기대한 상태 코드와 다름) */
  readonly scenarioErrors: string[] = [];
  private scenario = '';

  readonly kotlin: Target;
  readonly nest: Target;
  private readonly credentials: { username: string; password: string };

  constructor(kotlin: Target, nest: Target, credentials: { username: string; password: string }) {
    this.kotlin = kotlin;
    this.nest = nest;
    this.credentials = credentials;
  }

  private scenarioAllow = new Set<string>();

  setScenario(name: string): void {
    this.scenario = name;
    this.scenarioAllow.clear();
  }

  /** 지금 시나리오가 끝날 때까지 이 차이 규칙을 허용한다 (앞 단계의 허용된 차이가 상태로 남은 경우) */
  allowForScenario(ruleId: string): void {
    this.scenarioAllow.add(ruleId);
  }

  /** 두 서버에 같은 요청을 보내 비교한다 */
  async step(label: string, method: Method, path: string, options: StepOptions = {}): Promise<Pair> {
    const send = (target: Target) => target.request(method, path, options);
    const kotlin = await send(this.kotlin);
    const nest = await send(this.nest);
    const request = `${method} ${path}`;
    const differences: Difference[] = [];
    const allowed: Array<Difference & { ruleId: string }> = [];
    const context = {
      request,
      kotlinStatus: kotlin.status,
      nestStatus: nest.status,
      kotlinBody: kotlin.body,
      nestBody: nest.body,
    };
    for (const difference of diff(summary(kotlin), summary(nest))) {
      const rule = KNOWN_DIFFERENCES.find(
        (known) =>
          (known.global || options.allow?.includes(known.id) || this.scenarioAllow.has(known.id)) &&
          known.matches(difference, context),
      );
      if (rule) allowed.push({ ...difference, ruleId: rule.id });
      else differences.push(difference);
    }
    this.results.push({
      scenario: this.scenario,
      label,
      request: `${method} ${path}${options.body === undefined ? '' : ' ' + JSON.stringify(options.body).slice(0, 200)}`,
      differences,
      allowed,
      kotlin,
      nest,
    });
    if (options.expect !== undefined && kotlin.status !== options.expect) {
      this.scenarioErrors.push(
        `[${this.scenario}] ${label}: 기대 ${options.expect}, Kotlin ${kotlin.status}, Nest ${nest.status} - ${(JSON.stringify(kotlin.body) ?? '').slice(0, 200)}`,
      );
    }
    return { kotlin, nest, data: (kotlin.body as { data?: unknown } | undefined)?.data };
  }

  get = (label: string, path: string, options?: StepOptions) => this.step(label, 'GET', path, options);
  post = (label: string, path: string, body?: unknown, options?: StepOptions) =>
    this.step(label, 'POST', path, { ...options, body });
  put = (label: string, path: string, body?: unknown, options?: StepOptions) =>
    this.step(label, 'PUT', path, { ...options, body });
  patch = (label: string, path: string, body?: unknown, options?: StepOptions) =>
    this.step(label, 'PATCH', path, { ...options, body });
  delete = (label: string, path: string, options?: StepOptions) => this.step(label, 'DELETE', path, options);

  /** 같은 SQL 을 양쪽 DB 에 실행한다 (과거 시각이나 경계 상태를 만들 때) */
  async sqlBoth(text: string, params: unknown[] = []): Promise<void> {
    await this.kotlin.sql(text, params);
    await this.nest.sql(text, params);
  }

  /** 시나리오 사이에 쓰는 초기화. 사용자와 세션은 남긴다 */
  async reset(): Promise<void> {
    await this.sqlBoth(
      'TRUNCATE projects, labels, exp_events, user_quests, user_achievements, player_profiles RESTART IDENTITY CASCADE',
    );
  }

  async login(): Promise<void> {
    await this.kotlin.login(this.credentials.username, this.credentials.password);
    await this.nest.login(this.credentials.username, this.credentials.password);
  }

  logout(): void {
    this.kotlin.forgetCookies();
    this.nest.forgetCookies();
  }
}

const summary = (reply: Reply) => ({ status: reply.status, body: normalize(reply.body) });
