import type { Ticket } from '@/features/ticket/types.ts';
import { MarkdownView } from '@/components/markdown/MarkdownView.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';

interface TicketDetailBodyProps {
  ticket: Ticket;
}

export const TicketDetailBody = ({ ticket }: TicketDetailBodyProps) => {
  return (
    <PixelPanel title="설명">
      {ticket.description ? (
        <MarkdownView>{ticket.description}</MarkdownView>
      ) : (
        <p className="text-muted-foreground">설명이 없습니다.</p>
      )}
    </PixelPanel>
  );
};
