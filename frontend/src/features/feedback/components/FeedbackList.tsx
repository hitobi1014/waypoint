import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { FeedbackBadges } from '@/features/feedback/components/FeedbackBadges.tsx';
import type { Feedback } from '@/features/feedback/types.ts';
import { formatDisplayDateTime } from '@/utils/dateUtils.ts';

interface FeedbackListProps {
  items: Feedback[];
  onSelect: (feedback: Feedback) => void;
}

export const FeedbackList = ({ items, onSelect }: FeedbackListProps) => (
  <PixelPanel bodyClassName="p-0">
    <ul>
      {items.map((feedback) => (
        <li
          key={feedback.id}
          className="border-px-line border-b-2 border-dashed last:border-b-0"
        >
          <button
            type="button"
            onClick={() => onSelect(feedback)}
            className="hover:bg-px-inset focus-visible:outline-ring flex w-full flex-col gap-2 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <span className="flex flex-wrap items-center gap-2">
              <FeedbackBadges feedback={feedback} />
              <span className="text-muted-foreground ml-auto">
                {formatDisplayDateTime(feedback.createdAt)}
              </span>
            </span>
            <span className="font-prose line-clamp-2 break-words whitespace-pre-line">
              {feedback.content}
            </span>
            <span className="text-muted-foreground flex flex-wrap gap-x-4 break-all empty:hidden">
              {feedback.screen && <span>{feedback.screen}</span>}
              {feedback.appVersion && <span>v{feedback.appVersion}</span>}
              {feedback.hasPhoto && <span>사진 있음</span>}
              {feedback.ticketKey && <span>티켓 {feedback.ticketKey}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  </PixelPanel>
);
