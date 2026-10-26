import type { FormMode } from '@/types/form.ts';

export const TICKET_SUCCESS_MESSAGE: Record<FormMode, string> = {
  create: '티켓 생성에 성공했습니다',
  edit: '티켓 수정에 성공했습니다',
};

export const TICKET_FAILURE_MESSAGE: Record<FormMode, string> = {
  create: '티켓 생성에 실패했습니다',
  edit: '티켓 수정에 실패했습니다',
};
