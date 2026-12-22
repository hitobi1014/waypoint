import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { errorResponse, type ErrorResponse } from '../dto/api-response.js';
import { BusinessException } from './business.exception.js';
import { ErrorCode, type ErrorCodeDefinition } from './error-code.js';

interface Resolved {
  status: number;
  body: ErrorResponse;
}

const BODY_UNREADABLE_MESSAGE =
  '요청 본문이 올바르지 않습니다. 필수 필드 누락, 허용되지 않는 값(enum), 날짜 형식(yyyy-MM-dd)을 확인해주세요';

/** 전역 예외 처리. 모든 에러를 `{ success: false, error: { code, message, ... } }` 로 내려준다. */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.resolve(exception);

    response.status(status).json(errorResponse(body, Date.now()));
  }

  private resolve(exception: unknown): Resolved {
    if (exception instanceof BusinessException) {
      this.logger.warn(`Business exception: ${exception.errorCode.code} - ${exception.message}`);
      return {
        status: exception.errorCode.status,
        body: {
          code: exception.errorCode.code,
          message: exception.message,
          details: exception.details,
          fieldErrors: exception.fieldErrors,
        },
      };
    }

    // body-parser 가 던지는 에러 (JSON 형식 오류, 너무 큰 본문 등). Nest 가 HttpException 으로 감싸고 원본은 cause 에 둔다
    const parserType = (
      (exception as { cause?: { type?: unknown } } | null)?.cause ?? (exception as { type?: unknown } | null)
    )?.type;
    if (parserType === 'entity.parse.failed') {
      this.logger.warn('Request body not readable: JSON 형식 오류');
      return this.simple(ErrorCode.INVALID_INPUT_VALUE, BODY_UNREADABLE_MESSAGE);
    }
    if (parserType === 'entity.too.large') {
      this.logger.warn('Request body too large');
      return this.simple(ErrorCode.PAYLOAD_TOO_LARGE);
    }

    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    this.logger.error('Unexpected error occurred', exception instanceof Error ? exception.stack : String(exception));
    return this.simple(ErrorCode.INTERNAL_SERVER_ERROR, '예상치 못한 오류가 발생했습니다');
  }

  private fromHttpException(exception: HttpException): Resolved {
    const status = exception.getStatus();
    this.logger.warn(`HTTP exception: ${status} - ${exception.message}`);

    switch (status) {
      case 400:
        return this.simple(ErrorCode.INVALID_INPUT_VALUE);
      case 401:
        return this.simple(ErrorCode.UNAUTHORIZED);
      case 403:
        return this.simple(ErrorCode.FORBIDDEN);
      case 404:
        return this.simple(ErrorCode.NOT_FOUND);
      case 405:
        return this.simple(ErrorCode.METHOD_NOT_ALLOWED);
      case 413:
        return this.simple(ErrorCode.PAYLOAD_TOO_LARGE);
      case 415:
        return this.simple(ErrorCode.UNSUPPORTED_MEDIA_TYPE);
      default:
        return status >= 500
          ? this.simple(ErrorCode.INTERNAL_SERVER_ERROR)
          : { status, body: { code: ErrorCode.INVALID_INPUT_VALUE.code, message: exception.message } };
    }
  }

  private simple(errorCode: ErrorCodeDefinition, message: string = errorCode.message): Resolved {
    return { status: errorCode.status, body: { code: errorCode.code, message } };
  }
}
