import { StandardSchemaValidationPipe, type ArgumentMetadata } from '@nestjs/common';
import { BusinessException } from '../exception/business.exception.js';
import { ErrorCode } from '../exception/error-code.js';
import type { FieldError } from '../dto/api-response.js';

type Issue = { message: string; path?: ReadonlyArray<PropertyKey | { key: PropertyKey }> };

const toKey = (segment: PropertyKey | { key: PropertyKey }): string =>
  String(typeof segment === 'object' ? segment.key : segment);

/** 비밀번호, 문서 본문(최대 10만 자 초과분), 의견 사진(base64)은 응답에 되돌려 보내지 않는다 */
function isRedacted(field: string): boolean {
  return field.toLowerCase().includes('password') || field === 'content' || field === 'photo';
}

function valueAt(root: unknown, path: string[]): unknown {
  let current: unknown = root;
  for (const key of path) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/** 스키마 검증 실패를 기존 `MethodArgumentNotValidException` 응답 모양(400 INVALID_INPUT + fieldErrors)으로 만든다 */
export class SchemaValidationException extends BusinessException {
  constructor(fieldErrors: FieldError[]) {
    super(ErrorCode.INVALID_INPUT_VALUE, { customMessage: '입력값 검증에 실패했습니다', fieldErrors });
  }
}

/**
 * 전역 스키마 검증 파이프. `@Body({ schema })` 처럼 스키마를 선언한 파라미터만 검증한다.
 * 실패하면 거부된 값(rejectedValue)을 붙여 `SchemaValidationException` 으로 던진다.
 */
export class AppSchemaValidationPipe extends StandardSchemaValidationPipe {
  constructor() {
    super({
      exceptionFactory: (issues: readonly Issue[]) =>
        new SchemaValidationException(
          issues.map((issue) => ({
            field: (issue.path ?? []).map(toKey).join('.'),
            rejectedValue: undefined, // transform() 에서 원본 값으로 채운다
            message: issue.message,
          })),
        ),
    });
  }

  override async transform<T = any>(value: T, metadata: ArgumentMetadata): Promise<T> {
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (error instanceof SchemaValidationException) {
        throw new SchemaValidationException(
          error.fieldErrors!.map((fieldError) => ({
            ...fieldError,
            rejectedValue: isRedacted(fieldError.field)
              ? null
              : (valueAt(value, fieldError.field === '' ? [] : fieldError.field.split('.')) ?? null),
          })),
        );
      }
      throw error;
    }
  }
}
