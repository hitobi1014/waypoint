import {
  TICKET_PRIORITY_OPTIONS,
  type TicketPriority,
} from '@/features/ticket/constants/ticketPriority.ts';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

interface PriorityToggleProps {
  value: TicketPriority | null;
  onChange: (value: TicketPriority | null) => void;
}

export const PriorityField = ({ value, onChange }: PriorityToggleProps) => {
  return (
    <ToggleGroup
      variant="outline"
      value={value ? [value] : []}
      onValueChange={(values) =>
        onChange((values[0] as TicketPriority) || null)
      }
    >
      {TICKET_PRIORITY_OPTIONS.map((item) => {
        return (
          <ToggleGroupItem key={item.value} value={item.value}>
            {item.label}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
};
