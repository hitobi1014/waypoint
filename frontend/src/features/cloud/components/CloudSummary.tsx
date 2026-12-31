import type { CloudOverview } from '@/features/cloud/types.ts';
import { summarizeBilling } from '@/features/cloud/utils/billing.ts';
import { isPastDate } from '@/utils/dateUtils.ts';

/** 한 줄 요약: 유료 건수와 1년 금액, 다음 갱신일 */
export const CloudSummary = ({ accounts, usages }: CloudOverview) => {
  const { paidCount, yearlyTotal, nextRenewal } = summarizeBilling([
    ...accounts,
    ...usages,
  ]);

  return (
    <p className="text-muted-foreground">
      {paidCount > 0 ? (
        <>
          유료{' '}
          <span className="text-tone-khaki-ink">
            {paidCount}건, 연 {yearlyTotal}
          </span>
        </>
      ) : (
        '유료 없음'
      )}
      {nextRenewal && (
        <>
          {' · '}
          {isPastDate(nextRenewal) ? (
            <span className="text-tone-amber-ink">
              갱신일 지남 {nextRenewal}
            </span>
          ) : (
            `다음 갱신 ${nextRenewal}`
          )}
        </>
      )}
    </p>
  );
};
