import { Injectable, type PipeTransform } from '@nestjs/common';
import { BusinessException } from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import { FEEDBACK_STATUSES, type FeedbackStatus } from '../db/schema/index.js';

/** 선택 쿼리 파라미터 `status`. 없으면 undefined, 모르는 값은 400 INVALID_TYPE */
@Injectable()
export class FeedbackStatusPipe implements PipeTransform<string | undefined, FeedbackStatus | undefined> {
  transform(value: string | undefined): FeedbackStatus | undefined {
    if (value === undefined || value === '') return undefined;
    const status = FEEDBACK_STATUSES.find((candidate) => candidate === value);
    if (!status) {
      throw new BusinessException(ErrorCode.INVALID_TYPE_VALUE, {
        customMessage: `파라미터 'status'는 ${FEEDBACK_STATUSES.join(', ')} 중 하나여야 합니다`,
      });
    }
    return status;
  }
}
