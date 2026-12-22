import type { Server } from 'node:http';
import request from 'supertest';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface RequestOptions {
  body?: object | string;
  headers?: Record<string, string>;
  /** false 이면 CSRF 헤더를 붙이지 않는다 (공격자가 보낸 요청 흉내) */
  csrf?: boolean;
}

/**
 * 쿠키를 기억하는 가짜 브라우저. 서버가 내려준 `Set-Cookie` 를 저장하고 다음 요청에 `Cookie` 로 보낸다.
 * 프론트처럼 `XSRF-TOKEN` 쿠키 값을 `X-XSRF-TOKEN` 헤더로 되돌려 보낸다.
 */
export class Browser {
  readonly cookies = new Map<string, string>();
  /** 마지막 응답의 원본 Set-Cookie 헤더들 (속성 검사용) */
  lastSetCookies: string[] = [];

  constructor(private readonly server: Server) {}

  async request(method: Method, path: string, options: RequestOptions = {}): Promise<request.Response> {
    let req = request(this.server)[method](path);
    if (this.cookies.size > 0) {
      req = req.set('Cookie', [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '));
    }
    const token = this.cookies.get('XSRF-TOKEN');
    if (options.csrf !== false && token && method !== 'get') req = req.set('X-XSRF-TOKEN', token);
    for (const [name, value] of Object.entries(options.headers ?? {})) req = req.set(name, value);
    if (options.body !== undefined) req = req.send(options.body);

    const res = await req;
    this.absorb(res.headers['set-cookie'] as unknown as string[] | undefined);
    return res;
  }

  get(path: string, options?: RequestOptions): Promise<request.Response> {
    return this.request('get', path, options);
  }
  post(path: string, options?: RequestOptions): Promise<request.Response> {
    return this.request('post', path, options);
  }
  put(path: string, options?: RequestOptions): Promise<request.Response> {
    return this.request('put', path, options);
  }
  patch(path: string, options?: RequestOptions): Promise<request.Response> {
    return this.request('patch', path, options);
  }
  delete(path: string, options?: RequestOptions): Promise<request.Response> {
    return this.request('delete', path, options);
  }

  /** 마지막 응답이 내려준 이 이름의 Set-Cookie 헤더 전체 */
  setCookieHeader(name: string): string | undefined {
    return this.lastSetCookies.find((header) => header.startsWith(`${name}=`));
  }

  private absorb(setCookies: string[] | undefined): void {
    this.lastSetCookies = setCookies ?? [];
    for (const header of this.lastSetCookies) {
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
