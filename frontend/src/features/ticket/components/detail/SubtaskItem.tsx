import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import CustomBadge from '@/components/CustomBadge.tsx';
import { TICKET_PRIORITY_CONFIG } from '@/features/ticket/constants/ticketPriority.ts';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import { cn } from '@/lib/utils.ts';
import { formatDisplayDate } from '@/utils/dateUtils.ts';
import type { SubtaskSummary } from '@/features/ticket/types.ts';

interface SubtaskItemProps {
  subtask: SubtaskSummary;
  onToggle: (subtaskId: number, status: TicketStatus) => void;
}

export const SubtaskItem = ({ subtask, onToggle }: SubtaskItemProps) => {
  const isDone = subtask.status === 'DONE';
  const priority = TICKET_PRIORITY_CONFIG[subtask.priority];

  return (
    <li className="flex items-center gap-3 border-b py-2.5 last:border-b-0">
      <Checkbox
        checked={isDone}
        aria-label={`${subtask.title} 완료`}
        onCheckedChange={(checked) =>
          onToggle(subtask.id, checked ? 'DONE' : 'TODO')
        }
      />
      <Link
        to={`/tickets/${subtask.id}`}
        className={cn(
          'min-w-0 flex-1 truncate hover:underline',
          isDone && 'text-muted-foreground line-through',
        )}
        title={subtask.title}
      >
        {subtask.title}
      </Link>
      {/* DONE이 아닌 진행 상태(IN_PROGRESS 등)는 체크박스만으로 알 수 없어 뱃지로 보여준다 */}
      {!isDone && subtask.status !== 'TODO' && (
        <CustomBadge
          label={TICKET_STATUS_CONFIG[subtask.status].label}
          className={TICKET_STATUS_CONFIG[subtask.status].badgeClassName}
        />
      )}
      <CustomBadge
        label={priority.label}
        className={cn('shrink-0', priority.badgeClassName)}
      />
      {subtask.dueDate && (
        <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
          <CalendarDays className="size-3" />
          {formatDisplayDate(subtask.dueDate)}
        </span>
      )}
    </li>
  );
};
