import { useSearchParams } from 'react-router-dom'

export function TicketList() {
  const [searchParams] = useSearchParams()
  const ticketId = searchParams.get('ticket')

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-foreground">All Tickets</h1>
      <p className="mt-4 text-muted-foreground">
        전체 티켓 목록 / 검색 / 필터링 페이지
      </p>
      {ticketId && (
        <div className="mt-4 rounded-lg border border-accent bg-accent-bg p-4">
          <p className="text-sm text-accent-foreground">
            Ticket Detail Panel (Ticket ID: {ticketId})
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            여기에 TicketDetailPanel 컴포넌트가 사이드 패널 또는 모달로 표시됩니다.
          </p>
        </div>
      )}
    </div>
  )
}
