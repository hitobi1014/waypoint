import type { FormMode } from '@/types/form.ts';

export const TICKET_SUCCESS_MESSAGE: Record<FormMode, string> = {
  create: '티켓 생성에 성공했습니다',
  edit: '티켓 수정에 성공했습니다',
};

export const TICKET_FAILURE_MESSAGE: Record<FormMode, string> = {
  create: '티켓 생성에 실패했습니다',
  edit: '티켓 수정에 실패했습니다',
};

export const TICKET_DELETE_SUCCESS_MESSAGE: string = '티켓 삭제에 성공했습니다';
export const TICKET_DELETE_FAILURE_MESSAGE: string =
  '티켓 삭제를 실패했습니다. 다시 시도해주세요.';

export const TICKET_STATUS_UPDATE_FAILURE_MESSAGE: string =
  '티켓 상태 변경에 실패했습니다.';
