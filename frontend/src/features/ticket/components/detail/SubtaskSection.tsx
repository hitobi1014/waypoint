import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { SubtaskProgress } from '@/features/ticket/components/SubtaskProgress.tsx';
import { SubtaskItem } from '@/features/ticket/components/detail/SubtaskItem.tsx';
import { useStatusUpdateTicket } from '@/features/ticket/api/useTickets.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { Ticket } from '@/features/ticket/types.ts';
import { toast } from '@/components/ui/toast.tsx';
import { TICKET_STATUS_UPDATE_FAILURE_MESSAGE } from '@/features/ticket/constants/apiMessage.ts';

interface SubtaskSectionProps {
  ticket: Ticket; // 부모 티켓
}

// 부모 티켓 상세의 서브태스크 목록 (체크 = DONE, 해제 = TODO)
export const SubtaskSection = ({ ticket }: SubtaskSectionProps) => {
  const queryClient = useQueryClient();
  const updateStatus = useStatusUpdateTicket();

  const handleToggle = (subtaskId: number, status: TicketStatus) => {
    updateStatus.mutate(
      { ticketId: subtaskId, status },
      {
        onError: (error) =>
          toast.add({
            type: 'error',
            priority: 'high',
            title: '상태 변경 실패',
            description: error.message || TICKET_STATUS_UPDATE_FAILURE_MESSAGE,
          }),
        // 훅은 상세 캐시를 stale 처리만 하므로, 목록(subtasks)이 바로 갱신되게 부모 상세를 다시 받는다
        onSettled: () =>
          queryClient.invalidateQueries({
            queryKey: ['tickets', 'detail', ticket.id],
          }),
      },
    );
  };

  const percent =
    ticket.subtaskCount > 0
      ? Math.round((ticket.doneSubtaskCount / ticket.subtaskCount) * 100)
      : 0;

  return (
    <section className="bg-card flex flex-col gap-4 rounded-lg border p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-muted-foreground text-sm font-semibold">
            서브태스크
          </h2>
          <SubtaskProgress
            total={ticket.subtaskCount}
            done={ticket.doneSubtaskCount}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link to={`/tickets/${ticket.id}/subtasks/new`} />}
        >
          <Plus className="size-4" />
          서브태스크 추가
        </Button>
      </div>

      {ticket.subtaskCount > 0 && <Progress value={percent} />}

      {ticket.subtasks.length === 0 ? (
        <p className="text-muted-foreground text-sm">서브태스크가 없습니다.</p>
      ) : (
        <ul className="flex flex-col">
          {ticket.subtasks.map((subtask) => (
            <SubtaskItem
              key={subtask.id}
              subtask={subtask}
              onToggle={handleToggle}
            />
          ))}
        </ul>
      )}
    </section>
  );
};
