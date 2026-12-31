import { parseISO } from 'date-fns';
import { z } from 'zod';
import {
  BILLING_CYCLES,
  CLOUD_ENVIRONMENTS,
  CLOUD_ROLES,
  CURRENCIES,
} from '@/features/cloud/constants/cloud.ts';
import type {
  Billing,
  CloudAccount,
  CloudAccountRequest,
  CloudUsage,
  CloudUsageRequest,
} from '@/features/cloud/types.ts';
import { toApiDate } from '@/utils/dateUtils.ts';

const text = (max: number) =>
  z
    .string()
    .trim()
    .refine((v) => v.length <= max, `${max}자까지입니다`);

const required = (max: number, message: string) =>
  text(max).refine((v) => v !== '', message);

const url = text(500).refine(
  (v) => v === '' || (/^https?:\/\//i.test(v) && URL.canParse(v)),
  'http:// 또는 https:// 로 시작하는 주소를 입력해주세요',
);

const billing = {
  price: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (/^\d{1,8}(\.\d{1,2})?$/.test(v) && Number(v) > 0),
      '0보다 큰 숫자를 입력해주세요 (소수 둘째 자리까지)',
    ),
  currency: z.enum(CURRENCIES),
  billingCycle: z.enum(BILLING_CYCLES),
  renewsOn: z.date().optional(),
};

export const cloudAccountSchema = z.object({
  platform: required(50, '플랫폼을 입력해주세요'),
  login: required(254, '계정을 입력해주세요'),
  plan: text(50),
  slotLimit: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (/^\d{1,6}$/.test(v) && +v >= 1 && +v <= 100_000),
      '1 이상의 숫자를 입력해주세요',
    ),
  consoleUrl: url,
  memo: text(500),
  ...billing,
});

export const cloudUsageSchema = z
  .object({
    projectId: z.number({ message: '프로젝트를 선택해주세요' }),
    accountId: z.number({ message: '계정을 선택해주세요' }),
    role: z.enum(CLOUD_ROLES, { message: '역할을 선택해주세요' }),
    service: text(50),
    environment: z.enum(CLOUD_ENVIRONMENTS),
    serviceUrl: url,
    consoleUrl: url,
    logUrl: url,
    memo: text(500),
    ...billing,
  })
  // 기타는 OAuth, 외부 API 등 여러 가지라 이름이 없으면 서로 구분되지 않는다
  .refine(({ role, service }) => role !== 'ETC' || service !== '', {
    path: ['service'],
    message: '기타 항목은 이름을 입력해주세요',
    when: () => true,
  });

export type CloudAccountFormValues = z.infer<typeof cloudAccountSchema>;
export type CloudUsageFormValues = z.infer<typeof cloudUsageSchema>;
/** 요금 입력란(BillingFields)이 쓰는 값. 두 폼에 똑같이 들어 있다 */
export type BillingFormValues = Pick<
  CloudAccountFormValues,
  'price' | 'currency' | 'billingCycle' | 'renewsOn'
>;

const toBillingForm = (value?: Billing): BillingFormValues => ({
  price: value?.price?.toString() ?? '',
  currency: value?.currency ?? 'USD',
  billingCycle: value?.billingCycle ?? 'MONTHLY',
  renewsOn: value?.renewsOn ? parseISO(value.renewsOn) : undefined,
});

const toBilling = (form: BillingFormValues): Billing => ({
  price: form.price ? Number(form.price) : null,
  currency: form.price ? form.currency : null,
  billingCycle: form.price ? form.billingCycle : null,
  renewsOn: toApiDate(form.renewsOn),
});

export const toAccountForm = (
  account?: CloudAccount,
): CloudAccountFormValues => ({
  platform: account?.platform ?? '',
  login: account?.login ?? '',
  plan: account?.plan ?? '',
  slotLimit: account?.slotLimit?.toString() ?? '',
  consoleUrl: account?.consoleUrl ?? '',
  memo: account?.memo ?? '',
  ...toBillingForm(account),
});

export const toAccountRequest = (
  form: CloudAccountFormValues,
): CloudAccountRequest => ({
  platform: form.platform,
  login: form.login,
  plan: form.plan || null,
  slotLimit: form.slotLimit ? Number(form.slotLimit) : null,
  consoleUrl: form.consoleUrl || null,
  memo: form.memo || null,
  ...toBilling(form),
});

export const toUsageForm = (
  usage?: Partial<CloudUsage>,
): Partial<CloudUsageFormValues> => ({
  projectId: usage?.projectId,
  accountId: usage?.accountId,
  role: usage?.role,
  service: usage?.service ?? '',
  environment: usage?.environment ?? 'PRODUCTION',
  serviceUrl: usage?.serviceUrl ?? '',
  consoleUrl: usage?.consoleUrl ?? '',
  logUrl: usage?.logUrl ?? '',
  memo: usage?.memo ?? '',
  ...toBillingForm(usage as Billing | undefined),
});

export const toUsageRequest = (
  form: CloudUsageFormValues,
): CloudUsageRequest => ({
  projectId: form.projectId,
  accountId: form.accountId,
  role: form.role,
  service: form.service || null,
  environment: form.environment,
  serviceUrl: form.serviceUrl || null,
  consoleUrl: form.consoleUrl || null,
  logUrl: form.logUrl || null,
  memo: form.memo || null,
  ...toBilling(form),
});
