import { Injectable, type PipeTransform, type ArgumentMetadata } from '@nestjs/common';
import { BusinessException } from '../exception/business.exception.js';
import { ErrorCode } from '../exception/error-code.js';
import { isValidIsoDate } from './strict-date.js';

const INTEGER_PATTERN = /^-?\d+$/;

/**
 * 경로/쿼리의 정수 파라미터를 읽는다.
 *  - 값이 없으면 400 MISSING_PARAMETER
 *  - 정수가 아니면 400 INVALID_TYPE
 *  - `positiveMessage` 가 주어지고 1 미만이면 400 INVALID_INPUT (fieldErrors 포함)
 *
 * 사용: `@Param('id', new IntParamPipe(ValidationMessages.TICKET_ID_POSITIVE)) id: number`
 */
@Injectable()
export class IntParamPipe implements PipeTransform<string | undefined, number> {
  constructor(private readonly positiveMessage?: string) {}

  transform(value: string | undefined, metadata: ArgumentMetadata): number {
    const name = metadata.data ?? 'parameter';

    if (value === undefined || value === '') {
      throw new BusinessException(ErrorCode.MISSING_REQUEST_PARAMETER, {
        customMessage: `필수 파라미터 '${name}'가 누락되었습니다`,
      });
    }
    const parsed = Number(value);
    if (!INTEGER_PATTERN.test(value) || !Number.isSafeInteger(parsed)) {
      throw new BusinessException(ErrorCode.INVALID_TYPE_VALUE, {
        customMessage: `파라미터 '${name}'의 타입이 올바르지 않습니다. 정수 타입이 필요합니다.`,
      });
    }
    if (this.positiveMessage !== undefined && parsed < 1) {
      throw new BusinessException(ErrorCode.INVALID_INPUT_VALUE, {
        customMessage: '입력값 검증에 실패했습니다',
        fieldErrors: [{ field: name, rejectedValue: parsed, message: this.positiveMessage }],
      });
    }
    return parsed;
  }
}

/** 선택 쿼리 파라미터 `yyyy-MM-dd`. 없으면 undefined, 형식이 틀리면 400 INVALID_TYPE */
@Injectable()
export class OptionalDateParamPipe implements PipeTransform<string | undefined, string | undefined> {
  transform(value: string | undefined, metadata: ArgumentMetadata): string | undefined {
    if (value === undefined || value === '') return undefined;
    if (!isValidIsoDate(value)) {
      throw new BusinessException(ErrorCode.INVALID_TYPE_VALUE, {
        customMessage: `파라미터 '${metadata.data ?? 'parameter'}'의 타입이 올바르지 않습니다. LocalDate 타입이 필요합니다.`,
      });
    }
    return value;
  }
}

/** 선택 쿼리 파라미터 `true|false`. 없으면 기본값, 그 외 값은 400 INVALID_TYPE */
@Injectable()
export class BooleanParamPipe implements PipeTransform<string | undefined, boolean> {
  constructor(private readonly defaultValue: boolean) {}

  transform(value: string | undefined, metadata: ArgumentMetadata): boolean {
    if (value === undefined || value === '') return this.defaultValue;
    if (value === 'true') return true;
    if (value === 'false') return false;
    throw new BusinessException(ErrorCode.INVALID_TYPE_VALUE, {
      customMessage: `파라미터 '${metadata.data ?? 'parameter'}'의 타입이 올바르지 않습니다. boolean 타입이 필요합니다.`,
    });
  }
}

/** 선택 정수 쿼리 파라미터. 없으면 undefined, 있으면 `IntParamPipe` 와 같은 규칙으로 검증한다 */
@Injectable()
export class OptionalPositiveIntPipe implements PipeTransform<string | undefined, number | undefined> {
  private readonly required: IntParamPipe;

  constructor(positiveMessage?: string) {
    this.required = new IntParamPipe(positiveMessage);
  }

  transform(value: string | undefined, metadata: ArgumentMetadata): number | undefined {
    return value === undefined || value === '' ? undefined : this.required.transform(value, metadata);
  }
}

/**
 * 범위가 있는 선택 정수 쿼리 파라미터. 없으면 기본값, 정수가 아니면 400 INVALID_TYPE,
 * 범위를 벗어나면 400 INVALID_INPUT (fieldErrors 포함).
 *
 * 사용: `@Query('weeks', new RangedIntPipe(26, { min: 1, max: 53 })) weeks: number`
 */
@Injectable()
export class RangedIntPipe implements PipeTransform<string | undefined, number> {
  private readonly parser = new IntParamPipe();

  constructor(
    private readonly defaultValue: number,
    private readonly range: { min: number; max: number },
  ) {}

  transform(value: string | undefined, metadata: ArgumentMetadata): number {
    if (value === undefined || value === '') return this.defaultValue;
    const parsed = this.parser.transform(value, metadata);
    const name = metadata.data ?? 'parameter';
    const message =
      parsed < this.range.min
        ? `${name}는 ${this.range.min} 이상이어야 합니다`
        : parsed > this.range.max
          ? `${name}는 ${this.range.max} 이하여야 합니다`
          : undefined;
    if (message !== undefined) {
      throw new BusinessException(ErrorCode.INVALID_INPUT_VALUE, {
        customMessage: '입력값 검증에 실패했습니다',
        fieldErrors: [{ field: name, rejectedValue: parsed, message }],
      });
    }
    return parsed;
  }
}
