import type { TicketListResponse } from '@/features/ticket/types.ts';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import CustomBadge from '@/components/CustomBadge.tsx';
import { TICKET_PRIORITY_CONFIG } from '@/features/ticket/constants/ticketPriority.ts';
import { cn } from '@/lib/utils.ts';
import { TicketActionsMenu } from '@/features/ticket/components/TicketActionsMenu.tsx';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import { formatDisplayDate, formatDisplayDateTime } from '@/utils/dateUtils.ts';
import { useProjectIdParam } from '@/features/ticket/hooks/useProjectIdParam.ts';
import { SubtaskProgress } from '@/features/ticket/components/SubtaskProgress.tsx';
import { TicketLabelCell } from '@/features/ticket/components/table/TicketLabelCell.tsx';
import { EmptyTicketTable } from '@/features/ticket/components/table/EmptyTicketTable.tsx';
import { TicketTableSkeleton } from '@/features/ticket/components/table/TicketTableSkeleton.tsx';

interface TicketTableProps {
  tickets: TicketListResponse[];
  onTicketClick: (ticket: TicketListResponse) => void;
  onDelete: (ticket: TicketListResponse) => void;
  isLoading?: boolean;
}

export const TicketTable = ({
  tickets,
  onTicketClick,
  onDelete,
  isLoading = false,
}: TicketTableProps) => {
  const projectId = useProjectIdParam();
  // 헤더 컬럼 수와 맞출 것 (프로젝트 컬럼은 프로젝트 필터 선택 시 숨김)
  const columnCount = projectId === undefined ? 10 : 9;

  return (
    // 스크롤 컨테이너가 남은 높이를 채우고, 헤더는 sticky로 고정한다
    <Table containerClassName="min-h-0 flex-1 scrollbar-subtle">
      <TableHeader className="bg-background sticky top-0 z-10 shadow-[0_1px_0_var(--border)]">
        <TableRow>
          <TableHead>제목</TableHead>
          <TableHead>상태</TableHead>
          <TableHead>우선순위</TableHead>
          <TableHead>라벨</TableHead>
          {projectId === undefined && <TableHead>프로젝트</TableHead>}
          <TableHead>마일스톤</TableHead>
          <TableHead>예상시간</TableHead>
          <TableHead>마감일</TableHead>
          <TableHead>수정일</TableHead>
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading && <TicketTableSkeleton columnCount={columnCount} />}
        {!isLoading && tickets.length === 0 && (
          <EmptyTicketTable colSpan={columnCount} />
        )}
        {tickets.map((ticket) => {
          const priorityConfig = TICKET_PRIORITY_CONFIG[ticket.priority];
          const statusConfig = TICKET_STATUS_CONFIG[ticket.status];
          return (
            <TableRow
              key={ticket.id}
              tabIndex={0}
              className="cursor-pointer"
              onClick={() => onTicketClick(ticket)}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTicketClick(ticket);
                }
              }}
            >
              <TableCell className="max-w-64">
                <div className="flex items-center gap-2">
                  <span className="truncate" title={ticket.title}>
                    {ticket.title}
                  </span>
                  <SubtaskProgress
                    total={ticket.subtaskCount}
                    done={ticket.doneSubtaskCount}
                  />
                </div>
              </TableCell>
              <TableCell>
                <CustomBadge
                  label={statusConfig.label}
                  className={statusConfig.badgeClassName}
                />
              </TableCell>
              <TableCell>
                <CustomBadge
                  label={priorityConfig.label}
                  className={cn('shrink-0', priorityConfig.badgeClassName)}
                />
              </TableCell>
              <TableCell>
                <TicketLabelCell labels={ticket.labels} />
              </TableCell>
              {projectId === undefined && (
                <TableCell>{ticket.projectName}</TableCell>
              )}
              <TableCell>{ticket.milestoneTitle ?? '-'}</TableCell>
              <TableCell>
                {ticket.estimatedHours != null
                  ? `${ticket.estimatedHours}h`
                  : '-'}
              </TableCell>
              <TableCell>{formatDisplayDate(ticket.dueDate)}</TableCell>
              <TableCell>{formatDisplayDateTime(ticket.updatedAt)}</TableCell>
              <TableCell>
                <TicketActionsMenu onDelete={() => onDelete(ticket)} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
