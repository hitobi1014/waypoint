import { Injectable, type PipeTransform, type ArgumentMetadata } from '@nestjs/common';
import { BusinessException } from '../exception/business.exception.js';
import { ErrorCode } from '../exception/error-code.js';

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
