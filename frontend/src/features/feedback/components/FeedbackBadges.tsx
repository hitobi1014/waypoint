import CustomBadge from '@/components/CustomBadge.tsx';
import {
  FEEDBACK_STATUS_CONFIG,
  FEEDBACK_TYPE_CONFIG,
} from '@/features/feedback/constants/feedback.ts';
import type { Feedback } from '@/features/feedback/types.ts';

export const FeedbackBadges = ({
  feedback,
}: {
  feedback: Pick<Feedback, 'type' | 'status'>;
}) => {
  const type = FEEDBACK_TYPE_CONFIG[feedback.type];
  const status = FEEDBACK_STATUS_CONFIG[feedback.status];
  return (
    <>
      <CustomBadge label={type.label} className={type.badgeClassName} />
      <CustomBadge label={status.label} className={status.badgeClassName} />
    </>
  );
};
