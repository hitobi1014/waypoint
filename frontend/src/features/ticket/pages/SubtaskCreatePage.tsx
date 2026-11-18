import { useTicket } from '@/features/ticket/api/useTickets.ts';
import { useTicketIdParam } from '@/features/ticket/hooks/useTicketIdParam.ts';
import { TicketFormPage } from '@/features/ticket/components/TicketFormPage.tsx';
import {
  TicketNotFound,
  TicketPageSkeleton,
} from '@/features/ticket/components/TicketPageState.tsx';

// /tickets/:ticketId/subtasks/new — :ticketId는 부모 티켓
const SubtaskCreatePage = () => {
  const parentId = useTicketIdParam();
  const { data: parent, isLoading, isError } = useTicket(parentId);

  if (isLoading) return <TicketPageSkeleton />;
  // 서브태스크 아래에는 서브태스크를 만들 수 없다 (1 depth)
  if (isError || !parent || parent.parentTicketId != null) {
    return <TicketNotFound />;
  }

  return (
    <TicketFormPage
      key={parent.id}
      mode="create"
      parentTicket={parent}
      backTo={`/tickets/${parent.id}`}
      backLabel="티켓 상세"
    />
  );
};

export default SubtaskCreatePage;
