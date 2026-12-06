import {
  TICKET_PRIORITY_CONFIG,
  TICKET_PRIORITY_OPTIONS,
  type TicketPriority,
} from '@/features/ticket/constants/ticketPriority.ts';
import { TICKET_PRIORITY_ICON } from '@/components/pixel/ticketIcons.ts';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils.ts';

interface PriorityFieldProps {
  value: TicketPriority | null;
  onChange: (value: TicketPriority | null) => void;
}

// 선택된 우선순위: 해당 톤 배경 + 4px 톤 테두리로 또렷하게.
// (Toggle 기본 스타일의 aria-pressed/hover 배경이 이기지 않도록 같은 변형으로 한 번 더 지정한다)
const SELECTED_CLASS: Record<TicketPriority, string> = {
  LOW: 'bg-tone-neutral text-tone-neutral-ink aria-pressed:text-tone-neutral-ink aria-pressed:bg-tone-neutral hover:bg-tone-neutral aria-pressed:[--pxb-color:var(--tone-neutral-solid)] aria-pressed:hover:[--pxb-color:var(--tone-neutral-solid)]',
  MEDIUM:
    'bg-tone-navy text-tone-navy-ink aria-pressed:text-tone-navy-ink aria-pressed:bg-tone-navy hover:bg-tone-navy aria-pressed:[--pxb-color:var(--tone-navy-solid)] aria-pressed:hover:[--pxb-color:var(--tone-navy-solid)]',
  HIGH: 'bg-tone-amber text-tone-amber-ink aria-pressed:text-tone-amber-ink aria-pressed:bg-tone-amber hover:bg-tone-amber aria-pressed:[--pxb-color:var(--tone-amber-solid)] aria-pressed:hover:[--pxb-color:var(--tone-amber-solid)]',
  URGENT:
    'bg-tone-danger text-tone-danger-ink aria-pressed:text-tone-danger-ink aria-pressed:bg-tone-danger hover:bg-tone-danger aria-pressed:[--pxb-color:var(--tone-danger-solid)] aria-pressed:hover:[--pxb-color:var(--tone-danger-solid)]',
};

export const PriorityField = ({ value, onChange }: PriorityFieldProps) => {
  return (
    <ToggleGroup
      value={value ? [value] : []}
      onValueChange={(values) =>
        onChange((values[0] as TicketPriority) || null)
      }
      className="flex justify-between"
    >
      {TICKET_PRIORITY_OPTIONS.map((item) => {
        const selected = value === item.value;
        return (
          <ToggleGroupItem
            key={item.value}
            value={item.value}
            className={cn(
              'pixel-border h-10 gap-2 px-3',
              selected
                ? cn('pixel-border-thick', SELECTED_CLASS[item.value])
                : 'bg-px-inset text-muted-foreground [--pxb-color:var(--px-line-strong)]',
            )}
          >
            <PixelIcon
              name={selected ? 'check' : TICKET_PRIORITY_ICON[item.value]}
              className="size-4"
            />
            {TICKET_PRIORITY_CONFIG[item.value].label}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
};
