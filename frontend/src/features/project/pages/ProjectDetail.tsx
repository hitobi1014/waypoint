import { useParams, useSearchParams } from 'react-router-dom'

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const ticketId = searchParams.get('ticket')

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-foreground">Project Detail</h1>
      <p className="mt-4 text-muted-foreground">
        프로젝트 상세 페이지 (ID: {id})
      </p>
      <p className="mt-2 text-muted-foreground">
        칸반 보드, 마일스톤, 티켓 목록 등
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
