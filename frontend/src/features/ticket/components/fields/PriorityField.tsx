import { TICKET_PRIORITY_ICON } from '@/components/pixel/ticketIcons.ts';
import {
  PixelSegment,
  type SegmentTone,
} from '@/components/pixel/PixelSegment.tsx';
import {
  TICKET_PRIORITY_OPTIONS,
  type TicketPriority,
} from '@/features/ticket/constants/ticketPriority.ts';

interface PriorityFieldProps {
  value: TicketPriority | null;
  onChange: (value: TicketPriority) => void;
}

const TONE: Record<TicketPriority, SegmentTone> = {
  LOW: 'neutral',
  MEDIUM: 'navy',
  HIGH: 'amber',
  URGENT: 'danger',
};

const OPTIONS = TICKET_PRIORITY_OPTIONS.map((option) => ({
  ...option,
  icon: TICKET_PRIORITY_ICON[option.value],
  tone: TONE[option.value],
}));

export const PriorityField = ({ value, onChange }: PriorityFieldProps) => (
  <PixelSegment
    aria-label="우선순위"
    options={OPTIONS}
    value={value}
    onValueChange={onChange}
  />
);
