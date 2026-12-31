import { TICKET_STATUS_ICON } from '@/components/pixel/ticketIcons.ts';
import {
  PixelSegment,
  type SegmentOption,
} from '@/components/pixel/PixelSegment.tsx';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';

interface StatusFieldProps {
  value: TicketStatus | null;
  onValueChange: (value: TicketStatus) => void;
}

const OPTIONS: SegmentOption<TicketStatus>[] = [
  {
    value: 'BACKLOG',
    label: 'Backlog',
    icon: TICKET_STATUS_ICON.BACKLOG,
    tone: 'neutral',
  },
  { value: 'TODO', label: 'Todo', icon: TICKET_STATUS_ICON.TODO, tone: 'navy' },
  {
    value: 'IN_PROGRESS',
    // 폰 폭에서는 In 을 빼야 다섯 칸이 한 줄에 들어간다 (화면 낭독기는 그대로 읽는다)
    label: (
      <>
        <span className="max-md:sr-only">In </span>Progress
      </>
    ),
    icon: TICKET_STATUS_ICON.IN_PROGRESS,
    tone: 'khaki',
  },
  {
    value: 'REVIEW',
    label: 'Review',
    icon: TICKET_STATUS_ICON.REVIEW,
    tone: 'slate',
  },
  {
    value: 'DONE',
    label: 'Done',
    icon: TICKET_STATUS_ICON.DONE,
    tone: 'olive',
  },
];

export const StatusField = (props: StatusFieldProps) => (
  <PixelSegment aria-label="상태" options={OPTIONS} {...props} />
);
