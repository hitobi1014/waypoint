import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import { TICKET_STATUS_OPTIONS } from '@/features/ticket/constants/ticketStatus.ts';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectItem,
  SelectContent,
} from '@/components/ui/select';

interface StatusFieldProps {
  value: TicketStatus | null;
  onValueChange: (value: TicketStatus | null) => void;
}
export const StatusField = ({ value, onValueChange }: StatusFieldProps) => {
  return (
    <Select
      items={TICKET_STATUS_OPTIONS}
      value={value}
      onValueChange={onValueChange}
    >
      <SelectTrigger id="ticket-status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {TICKET_STATUS_OPTIONS.map((status) => (
            <SelectItem key={status.value} value={status.value}>
              {status.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
