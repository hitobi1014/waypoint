import { cn } from '@/lib/utils.ts';

export const FEEDBACK_STATUSES = ['NEW', 'CHECKED', 'ON_HOLD'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export type FeedbackType = 'BUG' | 'IMPROVEMENT';

interface BadgeConfig {
  label: string;
  badgeClassName: string;
}

export const FEEDBACK_STATUS_CONFIG: Record<FeedbackStatus, BadgeConfig> = {
  NEW: {
    label: '새 의견',
    badgeClassName: cn('bg-tone-navy text-tone-navy-ink'),
  },
  CHECKED: {
    label: '확인함',
    badgeClassName: cn('bg-tone-olive text-tone-olive-ink'),
  },
  ON_HOLD: {
    label: '보류',
    badgeClassName: cn('bg-tone-neutral text-tone-neutral-ink'),
  },
};

export const FEEDBACK_TYPE_CONFIG: Record<FeedbackType, BadgeConfig> = {
  BUG: {
    label: '버그',
    badgeClassName: cn('bg-tone-danger text-tone-danger-ink'),
  },
  IMPROVEMENT: {
    label: '개선',
    badgeClassName: cn('bg-tone-khaki text-tone-khaki-ink'),
  },
};
