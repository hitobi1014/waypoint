import { Link } from 'react-router-dom';
import { ScrollArea } from '@/components/ui/scroll-area.tsx';

interface TicketRowProps {
  ticketId: number;
  title: string;
  projectName: string;
  leading: React.ReactNode;
  trailing: React.ReactNode;
}

export const TicketRow = ({
  ticketId,
  title,
  projectName,
  leading,
  trailing,
}: TicketRowProps) => {
  return (
    <li className="h-14 border-t">
      <Link
        to={`/tickets/${ticketId}`}
        className="hover:bg-accent flex h-full items-center gap-3 rounded-md px-2"
      >
        {leading}
        {/* 티켓 제목, 아래는 프로젝트명 */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={title}>
            {title}
          </p>
          <p className="text-muted-foreground truncate text-xs">
            {projectName}
          </p>
        </div>
        {trailing}
      </Link>
    </li>
  );
};

interface TicketRowListProps {
  children: React.ReactNode;
}

// 행 높이(TicketRow의 h-14) × 5행 = max-h-70. 6번째 행부터는 스크롤.
// 행 높이를 바꾸면 max-h도 함께 바꾼다. pr-3은 스크롤바(w-2.5)가 우측 뱃지를 덮지 않게 하는 여백.
export const TicketRowList = ({ children }: TicketRowListProps) => {
  return (
    <ScrollArea viewportClassName="max-h-70">
      <ul className="pr-3">{children}</ul>
    </ScrollArea>
  );
};
