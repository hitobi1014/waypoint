import pg from 'pg';

export interface Reply {
  status: number;
  /** JSON 이면 파싱한 값, 본문이 없으면 undefined, 그 밖에는 원문 문자열 */
  body: unknown;
}

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** 비교 대상 서버 하나. 쿠키와 CSRF 를 브라우저처럼 처리하고, 자기 DB 에 SQL 을 직접 실행할 수 있다 */
export class Target {
  private readonly cookies = new Map<string, string>();
  readonly pool: pg.Pool;
  readonly name: 'kotlin' | 'nest';
  readonly baseUrl: string;

  constructor(name: 'kotlin' | 'nest', baseUrl: string, databaseUrl: string) {
    this.name = name;
    this.baseUrl = baseUrl;
    this.pool = new pg.Pool({ connectionString: databaseUrl, max: 2 });
  }

  async request(
    method: Method,
    path: string,
    options: { body?: unknown; csrf?: boolean; raw?: string } = {},
  ): Promise<Reply> {
    const headers: Record<string, string> = {};
    if (this.cookies.size > 0) headers.Cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    const token = this.cookies.get('XSRF-TOKEN');
    if (options.csrf !== false && token && method !== 'GET') headers['X-XSRF-TOKEN'] = token;
    let body: string | undefined;
    if (options.raw !== undefined) {
      body = options.raw;
      headers['Content-Type'] = 'application/json';
    } else if (options.body !== undefined) {
      body = JSON.stringify(options.body);
      headers['Content-Type'] = 'application/json';
    }
    const response = await fetch(this.baseUrl + path, { method, headers, body, redirect: 'manual' });
    this.absorb(response.headers.getSetCookie());
    const text = await response.text();
    if (text === '') return { status: response.status, body: undefined };
    try {
      return { status: response.status, body: JSON.parse(text) as unknown };
    } catch {
      return { status: response.status, body: text };
    }
  }

  /** 쿠키를 모두 버린다 (로그아웃한 브라우저) */
  forgetCookies(): void {
    this.cookies.clear();
  }

  /** CSRF 토큰 쿠키를 받은 뒤 테스트 계정으로 로그인한다 */
  async login(username: string, password: string): Promise<void> {
    this.forgetCookies();
    await this.request('GET', '/api/auth/me'); // XSRF-TOKEN 쿠키를 받는다
    const reply = await this.request('POST', '/api/auth/test-login', { body: { username, password } });
    if (reply.status !== 200)
      throw new Error(`${this.name} 테스트 로그인 실패: ${reply.status} ${JSON.stringify(reply.body)}`);
  }

  async sql(text: string, params: unknown[] = []): Promise<pg.QueryResult> {
    return this.pool.query(text, params);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  private absorb(setCookies: string[]): void {
    for (const header of setCookies) {
      const [pair, ...attributes] = header.split(';').map((part) => part.trim());
      const separator = pair.indexOf('=');
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      const expired = attributes.some((a) => /^max-age=0$/i.test(a) || /^expires=.*1970/i.test(a));
      if (expired || value === '') this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }
}
