import type { Ticket } from '@/features/ticket/types.ts';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';

interface TicketDetailBodyProps {
  ticket: Ticket;
}

export const TicketDetailBody = ({ ticket }: TicketDetailBodyProps) => {
  return (
    <PixelPanel title="설명">
      {ticket.description ? (
        // 긴 글은 읽기 편한 폰트(font-prose)로 표시한다. 근거는 /dev/styleguide 의 "본문 폰트 비교"
        <p className="font-prose leading-relaxed break-words whitespace-pre-wrap">
          {ticket.description}
        </p>
      ) : (
        <p className="text-muted-foreground">설명이 없습니다.</p>
      )}
    </PixelPanel>
  );
};
