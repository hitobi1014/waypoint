import type { Ticket } from '@/features/ticket/types.ts';

interface TicketDetailBodyProps {
  ticket: Ticket;
}

export const TicketDetailBody = ({ ticket }: TicketDetailBodyProps) => {
  return (
    <section className="bg-card flex flex-col gap-3 rounded-lg border p-6">
      <h2 className="text-muted-foreground text-sm font-semibold">설명</h2>
      {ticket.description ? (
        <p className="leading-relaxed break-words whitespace-pre-wrap">
          {ticket.description}
        </p>
      ) : (
        <p className="text-muted-foreground">설명이 없습니다.</p>
      )}
    </section>
  );
};
