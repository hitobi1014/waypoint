import { ChoiceChip } from '@/components/pixel/ChoiceChip.tsx';
import {
  FEEDBACK_STATUS_CONFIG,
  FEEDBACK_STATUSES,
  type FeedbackStatus,
} from '@/features/feedback/constants/feedback.ts';
import type { FeedbackCounts } from '@/features/feedback/types.ts';

interface FeedbackStatusFilterProps {
  counts?: FeedbackCounts;
  /** null 이면 전체 */
  value: FeedbackStatus | null;
  onChange: (value: FeedbackStatus | null) => void;
}

export const FeedbackStatusFilter = ({
  counts,
  value,
  onChange,
}: FeedbackStatusFilterProps) => (
  <div role="group" aria-label="상태로 거르기" className="flex flex-wrap gap-3">
    <ChoiceChip selected={value === null} onClick={() => onChange(null)}>
      전체
    </ChoiceChip>
    {FEEDBACK_STATUSES.map((status) => (
      <ChoiceChip
        key={status}
        selected={value === status}
        onClick={() => onChange(status)}
      >
        {FEEDBACK_STATUS_CONFIG[status].label}
        {counts && ` ${counts[status]}`}
      </ChoiceChip>
    ))}
  </div>
);
