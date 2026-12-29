import { Badge } from '@/components/ui/badge.tsx';

interface TicketIdBadgesProps {
  projectId: number;
  ticketId: number;
}

// 프로젝트 ID(P1)와 티켓 ID(#98). 제목보다 눈에 띄지 않도록 흐린 색으로 작게 표시한다.
export const TicketIdBadges = ({
  projectId,
  ticketId,
}: TicketIdBadgesProps) => {
  const badgeClassName = 'text-muted-foreground h-5 px-1.5 py-0';

  return (
    // 픽셀 테두리는 바깥으로 그려지므로 뱃지 사이를 8px 띄운다
    <div className="flex shrink-0 items-center gap-2">
      <Badge
        variant="outline"
        className={badgeClassName}
        title={`프로젝트 ID ${projectId}`}
      >
        P{projectId}
      </Badge>
      <Badge
        variant="outline"
        className={badgeClassName}
        title={`티켓 ID ${ticketId}`}
      >
        #{ticketId}
      </Badge>
    </div>
  );
};
