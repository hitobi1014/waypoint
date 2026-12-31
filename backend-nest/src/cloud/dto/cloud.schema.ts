import { z } from 'zod';
import { ValidationMessages } from '../../common/constant/validation-limits.js';
import { clearable } from '../../common/validation/schemas.js';
import { strictDate } from '../../common/validation/strict-date.js';
import { BILLING_CYCLES, CLOUD_ENVIRONMENTS, CLOUD_ROLES, CURRENCIES } from '../../db/schema/index.js';

const PLATFORM_MAX = 50;
const LOGIN_MAX = 254;
const URL_MAX = 500;
const MEMO_MAX = 500;
/** `NUMERIC(10,2)` */
const PRICE_LIMIT = 100_000_000;

/** 앞뒤 공백을 제거한 필수 문자열 */
const requiredText = (max: number, label: string) =>
  z
    .string({ error: `${label} 입력해 주세요` })
    .trim()
    .refine((value) => value !== '', { message: `${label} 입력해 주세요` })
    .refine((value) => value.length <= max, { message: `${max}자를 초과할 수 없습니다.` });

/** 앞뒤 공백을 제거하고, 비었거나 생략하면 null */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .refine((value) => value.length <= max, { message: `${max}자를 초과할 수 없습니다.` })
    .nullish()
    .transform((value) => value || null);

/** 화면에서 링크로 열기 때문에 http(s) 만 받는다. 비밀번호가 든 주소(DB 접속 주소 등)도 막는다 */
const isWebUrl = (value: string): boolean => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return /^https?:$/.test(url.protocol) && url.username === '' && url.password === '';
};

const optionalUrl = optionalText(URL_MAX).refine((value) => value === null || isWebUrl(value), {
  message: 'http:// 또는 https:// 로 시작하는 주소를 입력해 주세요',
});

const positiveId = (message: string) =>
  z.number({ error: message }).refine((value) => Number.isSafeInteger(value) && value >= 1, { message });

const billing = {
  price: clearable(
    z
      .number({ error: '요금은 숫자여야 합니다' })
      .refine((value) => value > 0 && value < PRICE_LIMIT, { message: '요금은 0보다 크고 1억보다 작아야 합니다' })
      .refine((value) => /^\d+(\.\d{1,2})?$/.test(String(value)), {
        message: '요금은 소수 둘째 자리까지 쓸 수 있습니다',
      }),
  ),
  currency: clearable(z.enum(CURRENCIES)),
  billingCycle: clearable(z.enum(BILLING_CYCLES)),
  renewsOn: clearable(strictDate),
};

type Billing = { price: number | null; currency: string | null; billingCycle: string | null };

/** 요금이 있으면 통화와 주기도 있어야 한다 */
const billingIssue = (value: Billing, ctx: z.RefinementCtx) => {
  if (value.price === null) return;
  if (value.currency === null) ctx.addIssue({ code: 'custom', path: ['currency'], message: '통화를 골라 주세요' });
  if (value.billingCycle === null)
    ctx.addIssue({ code: 'custom', path: ['billingCycle'], message: '요금 주기를 골라 주세요' });
};

/** 요금이 없으면 통화와 주기는 의미가 없으므로 지운다 */
const normalizeBilling = <T extends Billing>(value: T): T =>
  value.price === null ? { ...value, currency: null, billingCycle: null } : value;

/** 생성/수정 본문. 수정은 폼 전체 교체라 생략한 선택 필드는 null 로 지운다 */
export const cloudAccountSchema = z
  .object({
    platform: requiredText(PLATFORM_MAX, '플랫폼을'),
    login: requiredText(LOGIN_MAX, '계정을'),
    plan: optionalText(PLATFORM_MAX),
    slotLimit: clearable(
      z
        .number({ error: '개수는 숫자여야 합니다' })
        .refine((value) => Number.isInteger(value) && value >= 1 && value <= 100_000, {
          message: '개수는 1 이상 100,000 이하의 정수여야 합니다',
        }),
    ),
    consoleUrl: optionalUrl,
    ...billing,
    memo: optionalText(MEMO_MAX),
  })
  .superRefine(billingIssue)
  .transform(normalizeBilling);

export const cloudUsageSchema = z
  .object({
    projectId: positiveId(ValidationMessages.PROJECT_ID_POSITIVE),
    accountId: positiveId('계정ID는 1 이상이어야 합니다.'),
    role: z.enum(CLOUD_ROLES),
    service: optionalText(PLATFORM_MAX),
    environment: z.enum(CLOUD_ENVIRONMENTS),
    serviceUrl: optionalUrl,
    consoleUrl: optionalUrl,
    logUrl: optionalUrl,
    ...billing,
    memo: optionalText(MEMO_MAX),
  })
  .superRefine(billingIssue)
  .transform(normalizeBilling);

export type CloudAccountRequest = z.output<typeof cloudAccountSchema>;
export type CloudUsageRequest = z.output<typeof cloudUsageSchema>;
