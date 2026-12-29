import { Link, useNavigate } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { SubtaskProgress } from '@/features/ticket/components/SubtaskProgress.tsx';
import { SubtaskItem } from '@/features/ticket/components/detail/SubtaskItem.tsx';
import { useStatusUpdateTicket } from '@/features/ticket/api/useTickets.ts';
import type { TicketStatus } from '@/features/ticket/constants/ticketStatus.ts';
import type { Ticket } from '@/features/ticket/types.ts';
import { usePageShortcuts } from '@/hooks/usePageShortcuts.ts';
import { toast } from '@/components/ui/toast.tsx';
import { TICKET_STATUS_UPDATE_FAILURE_MESSAGE } from '@/features/ticket/constants/apiMessage.ts';

interface SubtaskSectionProps {
  ticket: Ticket; // 부모 티켓
}

// 부모 티켓 상세의 서브태스크 목록 (체크 = DONE, 해제 = TODO)
export const SubtaskSection = ({ ticket }: SubtaskSectionProps) => {
  const queryClient = useQueryClient();
  const updateStatus = useStatusUpdateTicket();
  const navigate = useNavigate();
  const createPath = `/tickets/${ticket.id}/subtasks/new`;
  usePageShortcuts([
    {
      code: 'KeyS',
      keyText: 'S',
      label: '서브태스크 추가',
      action: () => navigate(createPath),
    },
  ]);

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
    <PixelPanel
      title={
        <span className="flex items-center gap-3">
          서브태스크
          <SubtaskProgress
            total={ticket.subtaskCount}
            done={ticket.doneSubtaskCount}
          />
        </span>
      }
      actions={
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link to={createPath} />}
        >
          <PixelIcon name="plus" />
          서브태스크 추가
        </Button>
      }
      bodyClassName="flex flex-col gap-4"
    >
      {ticket.subtaskCount > 0 && (
        <PixelBar
          value={percent}
          label="서브태스크 진행률"
          fillClassName="bg-tone-olive-solid"
        />
      )}

      {ticket.subtasks.length === 0 ? (
        <p className="text-muted-foreground">서브태스크가 없습니다.</p>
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
    </PixelPanel>
  );
};
