import type { AccountView } from '@/features/cloud/utils/cloudView.ts';
import { cn } from '@/lib/utils.ts';

interface LoginTagProps {
  account: AccountView;
  /** 줄이지 않은 계정 이름 */
  full?: boolean;
}

/** 색 점 + 로그인 계정. 같은 계정은 어느 플랫폼에서나 같은 색이다 */
export const LoginTag = ({ account, full }: LoginTagProps) => (
  <span className="flex min-w-0 items-center gap-2">
    <span
      aria-hidden
      className={cn('size-2 shrink-0', account.colorClassName)}
    />
    <span className={full ? 'break-all' : 'truncate'} title={account.login}>
      {full ? account.login : account.shortLogin}
    </span>
  </span>
);
