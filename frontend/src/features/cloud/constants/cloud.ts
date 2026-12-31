export const CLOUD_ROLES = [
  'FE',
  'BE',
  'DB',
  'STORAGE',
  'DOMAIN',
  'ETC',
] as const;
export type CloudRole = (typeof CLOUD_ROLES)[number];

export const CLOUD_ROLE_LABEL: Record<CloudRole, string> = {
  FE: 'FE',
  BE: 'BE',
  DB: 'DB',
  STORAGE: 'Storage',
  DOMAIN: '도메인',
  ETC: '기타',
};

export const CLOUD_ENVIRONMENTS = ['PRODUCTION', 'DEVELOPMENT'] as const;
export type CloudEnvironment = (typeof CLOUD_ENVIRONMENTS)[number];

export const CLOUD_ENVIRONMENT_LABEL: Record<CloudEnvironment, string> = {
  PRODUCTION: '운영',
  DEVELOPMENT: '개발',
};

export const CURRENCIES = ['USD', 'KRW'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_LABEL: Record<Currency, string> = {
  USD: '달러',
  KRW: '원',
};

export const BILLING_CYCLES = ['MONTHLY', 'YEARLY'] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const BILLING_CYCLE_LABEL: Record<BillingCycle, string> = {
  MONTHLY: '매월',
  YEARLY: '매년',
};

/** 플랫폼 입력란의 추천 목록. 여기 없는 이름도 쓸 수 있다 */
export const PLATFORM_SUGGESTIONS = [
  'Vercel',
  'Google Cloud',
  'Supabase',
  'Neon',
  'Cloudflare',
  'Render',
  'AWS',
];
