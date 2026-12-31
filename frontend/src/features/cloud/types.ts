import type {
  BillingCycle,
  CloudEnvironment,
  CloudRole,
  Currency,
} from '@/features/cloud/constants/cloud.ts';

/** 무료면 price, currency, billingCycle 이 모두 null 이다 */
export interface Billing {
  price: number | null;
  currency: Currency | null;
  billingCycle: BillingCycle | null;
  /** yyyy-MM-dd */
  renewsOn: string | null;
}

export interface CloudAccountRequest extends Billing {
  platform: string;
  /** 이메일이나 아이디 */
  login: string;
  plan: string | null;
  /** 이 계정에 만들 수 있는 개수 */
  slotLimit: number | null;
  consoleUrl: string | null;
  memo: string | null;
}

export interface CloudAccount extends CloudAccountRequest {
  id: number;
}

export interface CloudUsageRequest extends Billing {
  projectId: number;
  accountId: number;
  role: CloudRole;
  /** 플랫폼 안의 서비스 이름. 없으면 플랫폼 이름을 보여 준다 */
  service: string | null;
  environment: CloudEnvironment;
  serviceUrl: string | null;
  consoleUrl: string | null;
  logUrl: string | null;
  memo: string | null;
}

export interface CloudUsage extends CloudUsageRequest {
  id: number;
}

export interface CloudOverview {
  accounts: CloudAccount[];
  usages: CloudUsage[];
}
