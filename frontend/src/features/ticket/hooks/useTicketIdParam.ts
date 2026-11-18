import { useParams } from 'react-router-dom';

// URL 경로(/tickets/:ticketId)의 티켓 id. 없거나 숫자가 아니면 undefined
export const useTicketIdParam = (): number | undefined => {
  const { ticketId } = useParams();
  const value = Number(ticketId);

  return Number.isInteger(value) && value > 0 ? value : undefined;
};
