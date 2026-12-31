import {
  TICKET_STATUS_CONFIG,
  TICKET_STATUS_OPTIONS,
  type TicketStatus,
} from '@/features/ticket/constants/ticketStatus.ts';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils.ts';

interface StatusFieldProps {
  value: TicketStatus | null;
  onValueChange: (value: TicketStatus) => void;
}

// 선택된 상태: 해당 톤 배경 + 4px 톤 테두리.
// (Toggle 기본 스타일의 aria-pressed/hover 배경이 이기지 않도록 같은 변형으로 한 번 더 지정한다)
const SELECTED_CLASS: Record<TicketStatus, string> = {
  BACKLOG:
    'aria-pressed:text-tone-neutral-ink aria-pressed:bg-tone-neutral aria-pressed:hover:bg-tone-neutral aria-pressed:[--pxb-color:var(--tone-neutral-solid)] aria-pressed:hover:[--pxb-color:var(--tone-neutral-solid)]',
  TODO: 'aria-pressed:text-tone-navy-ink aria-pressed:bg-tone-navy aria-pressed:hover:bg-tone-navy aria-pressed:[--pxb-color:var(--tone-navy-solid)] aria-pressed:hover:[--pxb-color:var(--tone-navy-solid)]',
  IN_PROGRESS:
    'aria-pressed:text-tone-khaki-ink aria-pressed:bg-tone-khaki aria-pressed:hover:bg-tone-khaki aria-pressed:[--pxb-color:var(--tone-khaki-solid)] aria-pressed:hover:[--pxb-color:var(--tone-khaki-solid)]',
  REVIEW:
    'aria-pressed:text-tone-slate-ink aria-pressed:bg-tone-slate aria-pressed:hover:bg-tone-slate aria-pressed:[--pxb-color:var(--tone-slate-solid)] aria-pressed:hover:[--pxb-color:var(--tone-slate-solid)]',
  DONE: 'aria-pressed:text-tone-olive-ink aria-pressed:bg-tone-olive aria-pressed:hover:bg-tone-olive aria-pressed:[--pxb-color:var(--tone-olive-solid)] aria-pressed:hover:[--pxb-color:var(--tone-olive-solid)]',
};

export const StatusField = ({ value, onValueChange }: StatusFieldProps) => (
  <ToggleGroup
    aria-label="상태"
    value={value ? [value] : []}
    // 고른 버튼을 다시 누르면 빈 배열이 온다. 상태는 필수라 그대로 둔다
    onValueChange={([next]) => next && onValueChange(next as TicketStatus)}
    className="w-full gap-1"
  >
    {TICKET_STATUS_OPTIONS.map((status) => (
      <ToggleGroupItem
        key={status.value}
        value={status.value}
        className={cn(
          'h-14 flex-auto px-1 leading-5',
          value === status.value
            ? cn('pixel-border-thick', SELECTED_CLASS[status.value])
            : 'text-muted-foreground',
        )}
      >
        {/* w-min: 폰 폭에서도 한 줄에 들어가도록 In Progress 를 두 줄로 쓴다 */}
        <span className="w-min text-center whitespace-normal">
          {TICKET_STATUS_CONFIG[status.value].label}
        </span>
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);
