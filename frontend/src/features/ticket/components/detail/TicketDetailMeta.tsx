import type { ReactNode } from 'react';
import { PixelBadge } from '@/components/pixel/PixelBadge.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { LabelDotBadge } from '@/features/label/components/LabelDotBadge.tsx';
import { formatDisplayDate, formatDisplayDateTime } from '@/utils/dateUtils.ts';
import type { Ticket } from '@/features/ticket/types.ts';

interface TicketDetailMetaProps {
  ticket: Ticket;
  projectName?: string;
  milestoneTitle?: string;
}

const MetaRow = ({ term, children }: { term: string; children: ReactNode }) => (
  <div className="border-px-line flex flex-col gap-1 border-b-2 border-dashed py-3 last:border-b-0">
    <dt className="text-muted-foreground">{term}</dt>
    <dd>{children}</dd>
  </div>
);

export const TicketDetailMeta = ({
  ticket,
  projectName,
  milestoneTitle,
}: TicketDetailMetaProps) => {
  return (
    <PixelPanel title="세부 정보" className="self-start">
      <dl>
        <MetaRow term="프로젝트">{projectName ?? '-'}</MetaRow>
        <MetaRow term="마일스톤">{milestoneTitle ?? '-'}</MetaRow>
        <MetaRow term="상태">
          <PixelBadge status={ticket.status} />
        </MetaRow>
        <MetaRow term="우선순위">
          <PixelBadge priority={ticket.priority} />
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
        <footer className="text-muted-foreground border-px-line mt-2 flex flex-col gap-1 border-t-2 pt-3">
          {ticket.createdAt && (
            <p>생성 {formatDisplayDateTime(ticket.createdAt, '-')}</p>
          )}
          {ticket.updatedAt && (
            <p>수정 {formatDisplayDateTime(ticket.updatedAt, '-')}</p>
          )}
        </footer>
      )}
    </PixelPanel>
  );
};
