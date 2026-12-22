import {
  Injectable,
  SetMetadata,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { map, type Observable } from 'rxjs';
import { successResponse } from '../dto/api-response.js';

const RAW_RESPONSE = 'rawResponse';

/** 응답 래퍼(`ApiResponse`)를 씌우지 않고 그대로 내려준다 (헬스체크 등) */
export const RawResponse = () => SetMetadata(RAW_RESPONSE, true);

/**
 * 핸들러의 반환값을 `{ success: true, data, timestamp }` 로 감싼다.
 * 204(본문 없음)와 `@RawResponse()` 는 감싸지 않는다.
 */
@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const raw = this.reflector.getAllAndOverride<boolean | undefined>(RAW_RESPONSE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (raw) return next.handle();

    const response = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(
      map((data: unknown) => (response.statusCode === 204 ? undefined : successResponse(data, Date.now()))),
    );
  }
}
