import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';

// 티켓 상세/수정 페이지 공용 로딩 화면
export const TicketPageSkeleton = () => (
  <div className="flex flex-col gap-6 px-10 py-7">
    <Skeleton className="h-5 w-48" />
    <Skeleton className="h-8 w-2/3" />
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  </div>
);

// 티켓 상세/수정 페이지 공용 조회 실패(없는 id 포함) 화면
export const TicketNotFound = () => (
  <div className="flex flex-col items-start gap-3 px-10 py-7">
    <p className="text-muted-foreground">티켓을 불러올 수 없습니다.</p>
    <Link to="/tickets" className="text-tone-navy-ink text-sm hover:underline">
      티켓 목록으로 돌아가기
    </Link>
  </div>
);
