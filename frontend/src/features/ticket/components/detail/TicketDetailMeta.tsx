import type { ReactNode } from 'react';
import CustomBadge from '@/components/CustomBadge.tsx';
import { LabelDotBadge } from '@/features/label/components/LabelDotBadge.tsx';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import { TICKET_PRIORITY_CONFIG } from '@/features/ticket/constants/ticketPriority.ts';
import { formatDisplayDate, formatDisplayDateTime } from '@/utils/dateUtils.ts';
import type { Ticket } from '@/features/ticket/types.ts';

interface TicketDetailMetaProps {
  ticket: Ticket;
  projectName?: string;
  milestoneTitle?: string;
}

const MetaRow = ({ term, children }: { term: string; children: ReactNode }) => (
  <div className="flex flex-col gap-1 border-b py-3 last:border-b-0">
    <dt className="text-muted-foreground text-xs">{term}</dt>
    <dd className="font-medium">{children}</dd>
  </div>
);

export const TicketDetailMeta = ({
  ticket,
  projectName,
  milestoneTitle,
}: TicketDetailMetaProps) => {
  const priority = TICKET_PRIORITY_CONFIG[ticket.priority];

  return (
    <aside className="bg-card rounded-lg border px-6 py-4">
      <h2 className="text-muted-foreground py-2 text-sm font-semibold">
        세부 정보
      </h2>
      <dl>
        <MetaRow term="프로젝트">{projectName ?? '-'}</MetaRow>
        <MetaRow term="마일스톤">{milestoneTitle ?? '-'}</MetaRow>
        <MetaRow term="상태">
          {TICKET_STATUS_CONFIG[ticket.status].label}
        </MetaRow>
        <MetaRow term="우선순위">
          <CustomBadge
            label={priority.label}
            className={priority.badgeClassName}
          />
        </MetaRow>
        <MetaRow term="마감일">{formatDisplayDate(ticket.dueDate)}</MetaRow>
        <MetaRow term="예상 소요시간">
          {ticket.estimatedHours != null ? `${ticket.estimatedHours}시간` : '-'}
        </MetaRow>
        <MetaRow term="라벨">
          {ticket.labels.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {ticket.labels.map((label) => (
                <LabelDotBadge
                  key={label.id}
                  name={label.name}
                  color={label.color}
                />
              ))}
            </div>
          ) : (
            '-'
          )}
        </MetaRow>
      </dl>
      {(ticket.createdAt || ticket.updatedAt) && (
        <footer className="text-muted-foreground mt-2 flex flex-col gap-1 border-t pt-3 text-xs">
          {ticket.createdAt && (
            <p>생성 {formatDisplayDateTime(ticket.createdAt, '-')}</p>
          )}
          {ticket.updatedAt && (
            <p>수정 {formatDisplayDateTime(ticket.updatedAt, '-')}</p>
          )}
        </footer>
      )}
    </aside>
  );
};
