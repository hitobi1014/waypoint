import { useTicket } from '@/features/ticket/api/useTickets.ts';
import { useTicketIdParam } from '@/features/ticket/hooks/useTicketIdParam.ts';
import { TicketFormPage } from '@/features/ticket/components/TicketFormPage.tsx';
import {
  TicketNotFound,
  TicketPageSkeleton,
} from '@/features/ticket/components/TicketPageState.tsx';

const TicketEditPage = () => {
  const ticketId = useTicketIdParam();
  const { data: ticket, isFetching, isError } = useTicket(ticketId);

  // 캐시된 값으로 폼을 먼저 채우면 이후 refetch 결과가 반영되지 않으므로 isFetching까지 로딩 취급
  if (isFetching) return <TicketPageSkeleton />;
  if (isError || !ticket) return <TicketNotFound />;

  return (
    <TicketFormPage
      key={ticket.id}
      mode="edit"
      initialData={ticket}
      backTo={`/tickets/${ticket.id}`}
      backLabel="티켓 상세"
    />
  );
};

export default TicketEditPage;
