import { Card, CardHeader } from '@/components/ui/card.tsx';
import { Link } from 'react-router-dom';

interface ProjectTicketsProps {
  id: string;
  totalTickets: number;
}

export const ProjectTickets = ({ id, totalTickets }: ProjectTicketsProps) => {
  return (
    <Card>
      <CardHeader>
        <span className="flex justify-between gap-2">
          <p>티켓 ({totalTickets})</p>
          {/*TODO 추후 구현 -> 클릭시 보드 보기로 전환 */}
          <Link
            to={`/tickets?projectId=${id}`}
            className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2"
          >
            보드에서 보기
          </Link>
        </span>
      </CardHeader>
      {/*TODO 수정예정*/}
      {/*<CardContent>*/}
      {/*  {project.totalTickets.length === 0 ? (*/}
      {/*    <p className="text-muted-foreground py-4 text-center text-sm">*/}
      {/*      아직 티켓이 없습니다*/}
      {/*    </p>*/}
      {/*  ) : (*/}
      {/*    <div className="space-y-2">*/}
      {/*      {project.totalTickets.map((ticket) => (*/}
      {/*        <div*/}
      {/*          key={ticket.id}*/}
      {/*          className="flex items-center justify-between gap-2"*/}
      {/*        >*/}
      {/*          <div className="flex items-center gap-1">*/}
      {/*            <div*/}
      {/*              className={cn(*/}
      {/*                'bg-primary h-2 w-2 rounded-full',*/}
      {/*                TICKET_STATUS_CONFIG[ticket.status].dotClassName,*/}
      {/*              )}*/}
      {/*            />*/}
      {/*            <p className="text-sm">{ticket.title}</p>*/}
      {/*          </div>*/}
      {/*          <CustomBadge*/}
      {/*            label={TICKET_STATUS_CONFIG[ticket.status].label}*/}
      {/*            className={cn(*/}
      {/*              TICKET_STATUS_CONFIG[ticket.status].badgeClassName,*/}
      {/*            )}*/}
      {/*          />*/}
      {/*        </div>*/}
      {/*      ))}*/}
      {/*    </div>*/}
      {/*  )}*/}
      {/*</CardContent>*/}
    </Card>
  );
};
