import type { AccountView } from '@/features/cloud/utils/cloudView.ts';
import { formatPrice } from '@/features/cloud/utils/billing.ts';

/** 플랜. 유료면 요금을 함께 보여 준다 */
export const AccountPlan = ({ account }: { account: AccountView }) => {
  const price = formatPrice(account);
  return (
    <span className="flex flex-wrap gap-x-2">
      <span className="text-muted-foreground">
        {account.plan ?? (price ? null : '무료')}
      </span>
      {price && <span className="text-tone-khaki-ink">{price}</span>}
    </span>
  );
};

/** 쓰는 개수 / 만들 수 있는 개수 */
export const AccountSlots = ({ account }: { account: AccountView }) => {
  if (account.slotLimit === null)
    return <span className="text-muted-foreground">-</span>;
  const isFull = account.usages.length >= account.slotLimit;
  return (
    <span className={isFull ? 'text-tone-amber-ink' : 'text-muted-foreground'}>
      {account.usages.length} / {account.slotLimit}
      {isFull && ' 가득 참'}
    </span>
  );
};
