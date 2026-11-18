import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTicket } from '@/features/ticket/api/useTickets.ts';
import { useTicketIdParam } from '@/features/ticket/hooks/useTicketIdParam.ts';
import { useTicketRelationNames } from '@/features/ticket/hooks/useTicketRelationNames.ts';
import {
  TicketNotFound,
  TicketPageSkeleton,
} from '@/features/ticket/components/TicketPageState.tsx';
import { TicketDetailHeader } from '@/features/ticket/components/detail/TicketDetailHeader.tsx';
import { TicketDetailBody } from '@/features/ticket/components/detail/TicketDetailBody.tsx';
import { TicketDetailMeta } from '@/features/ticket/components/detail/TicketDetailMeta.tsx';
import { DeleteTicketDialog } from '@/features/ticket/components/modal/DeleteTicketDialog.tsx';

const TicketDetailPage = () => {
  const ticketId = useTicketIdParam();
  const navigate = useNavigate();
  const { data: ticket, isLoading, isError } = useTicket(ticketId);
  const [deleteOpen, setDeleteOpen] = useState(false);
  // 훅은 early return보다 위에서 호출해야 한다
  const { projectName, milestoneTitle } = useTicketRelationNames(ticket);

  // 캐시된 값이 있으면 바로 보여주고 백그라운드에서 갱신한다 (수정 폼과 달리 입력값이 없다)
  if (isLoading) return <TicketPageSkeleton />;
  if (isError || !ticket) return <TicketNotFound />;

  return (
    <div className="flex flex-col gap-6 px-10 py-7">
      <TicketDetailHeader
        ticket={ticket}
        projectName={projectName}
        onDelete={() => setDeleteOpen(true)}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <TicketDetailBody ticket={ticket} />
        <TicketDetailMeta
          ticket={ticket}
          projectName={projectName}
          milestoneTitle={milestoneTitle}
        />
      </div>
      {deleteOpen && (
        <DeleteTicketDialog
          ticketId={ticket.id}
          ticketTitle={ticket.title}
          onClose={() => setDeleteOpen(false)}
          onDeleted={() => navigate('/tickets')}
        />
      )}
    </div>
  );
};

export default TicketDetailPage;
