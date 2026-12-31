import type { Currency } from '@/features/cloud/constants/cloud.ts';
import type { Billing } from '@/features/cloud/types.ts';

const formatMoney = (amount: number, currency: Currency) => {
  const text = amount.toLocaleString('ko-KR', { maximumFractionDigits: 2 });
  return currency === 'USD' ? `$${text}` : `${text}원`;
};

/** 예: '$12.2/년'. 무료면 null */
export const formatPrice = ({
  price,
  currency,
  billingCycle,
}: Billing): string | null =>
  price && currency
    ? `${formatMoney(price, currency)}/${billingCycle === 'YEARLY' ? '년' : '월'}`
    : null;

export interface BillingSummary {
  paidCount: number;
  /** 1년 동안 내는 금액. 통화가 섞이면 '$24.4 + 12,000원' */
  yearlyTotal: string;
  /** 가장 이른 갱신일 (yyyy-MM-dd). 이미 지났으면 날짜를 고쳐야 한다는 뜻이다 */
  nextRenewal: string | null;
}

export const summarizeBilling = (items: Billing[]): BillingSummary => {
  const paid = items.filter((item) => item.price !== null);
  const totals = new Map<Currency, number>();
  for (const { price, currency, billingCycle } of paid) {
    if (!price || !currency) continue;
    const yearly = billingCycle === 'MONTHLY' ? price * 12 : price;
    totals.set(currency, (totals.get(currency) ?? 0) + yearly);
  }
  return {
    paidCount: paid.length,
    yearlyTotal: [...totals]
      .map(([currency, amount]) => formatMoney(amount, currency))
      .join(' + '),
    nextRenewal:
      items.flatMap(({ renewsOn }) => renewsOn ?? []).sort()[0] ?? null,
  };
};
