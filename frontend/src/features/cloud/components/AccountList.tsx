import {
  AccountPlan,
  AccountSlots,
} from '@/features/cloud/components/AccountInfo.tsx';
import type { AccountsProps } from '@/features/cloud/components/AccountTable.tsx';
import { LoginTag } from '@/features/cloud/components/LoginTag.tsx';

/** 모바일: 플랫폼마다 로그인 계정을 세로로 */
export const AccountList = ({ platforms, onSelect }: AccountsProps) => (
  <div>
    {platforms.map(({ name, accounts }) => (
      <section key={name} className="border-px-line border-t-2 py-4">
        <h2 className="text-primary mb-3">{name}</h2>
        <div className="flex flex-col gap-4">
          {accounts.map((account) => (
            <button
              key={account.id}
              type="button"
              className="flex min-h-11 flex-col gap-1 text-left"
              onClick={() => onSelect(account)}
            >
              <LoginTag account={account} full />
              <span className="flex gap-4">
                <AccountPlan account={account} />
                {account.slotLimit !== null && (
                  <AccountSlots account={account} />
                )}
              </span>
              <span className="text-muted-foreground break-keep">
                {account.projectNames.join(', ') || '쓰는 프로젝트 없음'}
              </span>
            </button>
          ))}
        </div>
      </section>
    ))}
  </div>
);
