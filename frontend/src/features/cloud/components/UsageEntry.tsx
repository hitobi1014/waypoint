import type { UsageGroup } from '@/features/cloud/utils/cloudView.ts';
import { formatPrice } from '@/features/cloud/utils/billing.ts';
import { LoginTag } from '@/features/cloud/components/LoginTag.tsx';

interface UsageEntryProps {
  group: UsageGroup;
  onClick: (group: UsageGroup) => void;
}

/** 두 줄: 서비스와 플랜(유료면 요금), 로그인 계정 */
export const UsageEntry = ({ group, onClick }: UsageEntryProps) => {
  const { name, account, usages } = group;
  const price = formatPrice(usages[0]) ?? formatPrice(account);

  return (
    <button
      type="button"
      className="hover:text-primary block max-w-full text-left max-md:min-h-11"
      onClick={() => onClick(group)}
    >
      <span className="flex gap-2 whitespace-nowrap">
        {name}
        {usages.length > 1 && (
          <span className="text-muted-foreground">x{usages.length}</span>
        )}
        {price ? (
          <span className="text-tone-khaki-ink">{price}</span>
        ) : (
          <span className="text-muted-foreground">
            {account.plan ?? '무료'}
          </span>
        )}
      </span>
      <span className="text-muted-foreground block max-w-48">
        <LoginTag account={account} />
      </span>
    </button>
  );
};
