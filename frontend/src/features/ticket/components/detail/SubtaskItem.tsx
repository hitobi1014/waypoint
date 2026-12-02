import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { Checkbox } from '@/components/ui/checkbox';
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

  return (
    <li className="border-px-line flex items-center gap-3 border-b-2 border-dashed py-2.5 last:border-b-0">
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
        <PixelBadge status={subtask.status} />
      )}
      <PixelBadge priority={subtask.priority} className="shrink-0" />
      {subtask.dueDate && (
        <span className="text-muted-foreground flex shrink-0 items-center gap-1">
          <PixelIcon name="calendar" className="size-4" />
          {formatDisplayDate(subtask.dueDate)}
        </span>
      )}
    </li>
  );
};
