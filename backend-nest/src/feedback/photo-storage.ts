import { Inject, Injectable } from '@nestjs/common';
import { AwsClient } from 'aws4fetch';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';

const TIMEOUT_MS = 10_000;

/** 의견 사진 저장소. 버킷은 비공개이고 서버만 읽고 쓴다 */
export abstract class PhotoStorage {
  /** 설정이 없으면 false. 이때는 의견만 받고 사진은 저장하지 않는다 */
  abstract readonly enabled: boolean;
  abstract put(key: string, jpeg: Buffer): Promise<void>;
  /** @returns 없으면 undefined (보관 기간이 지나 지워진 사진 등) */
  abstract get(key: string): Promise<Buffer | undefined>;
  /** 이미 없는 사진을 지워도 성공한다 */
  abstract delete(key: string): Promise<void>;
}

/** Cloudflare R2 (S3 호환 API) */
@Injectable()
export class R2PhotoStorage extends PhotoStorage {
  private readonly client?: AwsClient;
  private readonly baseUrl: string;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    super();
    this.baseUrl = `${config.R2_ENDPOINT?.replace(/\/+$/, '')}/${config.R2_BUCKET}`;
    // 네 값이 모두 있거나 모두 없다 (설정 스키마가 확인한다)
    if (config.R2_ENDPOINT && config.R2_ACCESS_KEY_ID && config.R2_SECRET_ACCESS_KEY) {
      this.client = new AwsClient({
        accessKeyId: config.R2_ACCESS_KEY_ID,
        secretAccessKey: config.R2_SECRET_ACCESS_KEY,
        service: 's3',
        region: 'auto',
        retries: 1,
      });
    }
  }

  get enabled(): boolean {
    return this.client !== undefined;
  }

  async put(key: string, jpeg: Buffer): Promise<void> {
    const response = await this.request(key, {
      method: 'PUT',
      body: new Uint8Array(jpeg),
      headers: { 'Content-Type': 'image/jpeg' },
    });
    await response.body?.cancel();
    if (!response.ok) throw failure('PUT', response);
  }

  async get(key: string): Promise<Buffer | undefined> {
    const response = await this.request(key, { method: 'GET' });
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    await response.body?.cancel();
    if (response.status === 404) return undefined;
    throw failure('GET', response);
  }

  async delete(key: string): Promise<void> {
    const response = await this.request(key, { method: 'DELETE' });
    await response.body?.cancel();
    if (!response.ok && response.status !== 404) throw failure('DELETE', response);
  }

  private request(key: string, init: RequestInit): Promise<Response> {
    if (!this.client) throw new Error('R2 설정이 없습니다');
    return this.client.fetch(`${this.baseUrl}/${key}`, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  }
}

const failure = (method: string, response: Response) => new Error(`R2 ${method} 실패: ${response.status}`);
