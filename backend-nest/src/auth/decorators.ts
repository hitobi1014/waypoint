import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UserPrincipal } from './user-principal.js';

export const IS_PUBLIC = 'isPublic';

/** 로그인하지 않아도 호출할 수 있는 경로. 새 공개 경로는 반드시 이 데코레이터로 명시한다 */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** 로그인한 사용자 (`UserPrincipal`). 인증 가드를 통과한 요청에서만 쓴다 */
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): UserPrincipal => {
  const principal = context.switchToHttp().getRequest<Request>().principal;
  if (!principal)
    throw new Error('인증되지 않은 요청에서 CurrentUser 를 사용했습니다. @Public() 경로에서는 쓸 수 없습니다');
  return principal;
});
