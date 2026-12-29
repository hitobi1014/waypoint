import { IdBadge } from '@/components/IdBadge.tsx';

interface TicketIdBadgesProps {
  projectId: number;
  ticketId: number;
}

export const TicketIdBadges = ({
  projectId,
  ticketId,
}: TicketIdBadgesProps) => {
  return (
    // 픽셀 테두리는 바깥으로 그려지므로 뱃지 사이를 8px 띄운다
    <div className="flex shrink-0 items-center gap-2">
      <IdBadge type="project" id={projectId} />
      <IdBadge type="ticket" id={ticketId} />
    </div>
  );
};
