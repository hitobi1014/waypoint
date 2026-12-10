import { format } from 'date-fns';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useExpEvents } from '@/features/player/api/playerQueries.ts';
import type { ExpEvent } from '@/features/player/types.ts';
import { cn } from '@/lib/utils.ts';

const getEventTitle = ({ revokedAt, sourceType, title }: ExpEvent) => {
  if (revokedAt) return `완료 취소: ${title}`;
  if (sourceType === 'MILESTONE') return `마일스톤 클리어: ${title}`;
  if (sourceType === 'ACHIEVEMENT') return `업적 달성: ${title}`;
  if (sourceType === 'QUEST') return `퀘스트 달성: ${title}`;
  if (sourceType === 'SUBTASK') return `서브태스크: ${title}`;
  return title;
};

/** 최근 EXP 이력. 정렬은 서버가 한다. 대상이 지워졌을 수 있어 링크는 걸지 않는다 */
export const RecentExpList = () => {
  const { data, isPending } = useExpEvents();

  const renderList = () => {
    if (isPending) return <Skeleton className="h-32" />;
    if (!data) return <p>최근 이력을 불러오지 못했습니다.</p>;
    if (data.length === 0) {
      return (
        <p className="text-muted-foreground">
          티켓을 완료하면 여기에 쌓입니다.
        </p>
      );
    }

    return (
      <ul className="divide-px-line divide-y-2 divide-dashed">
        {data.map((event) => (
          <li key={event.id} className="flex min-h-11 items-center gap-3">
            {/* 모바일은 날짜를 제목 아래로 내려 제목 자리를 넓힌다 */}
            <div className="flex min-w-0 flex-1 flex-col py-1 md:flex-row md:items-center md:gap-3">
              <span className="min-w-0 flex-1 truncate">
                {getEventTitle(event)}
              </span>
              <span className="text-muted-foreground shrink-0">
                {format(event.revokedAt ?? event.awardedAt, 'M/d HH:mm')}
              </span>
            </div>
            <span
              className={cn(
                'w-12 shrink-0 text-right',
                event.revokedAt ? 'text-destructive' : 'text-primary',
              )}
            >
              {event.revokedAt ? '−' : '+'}
              {event.amount}
            </span>
          </li>
        ))}
      </ul>
    );
  };

  return <PixelPanel title="최근 EXP">{renderList()}</PixelPanel>;
};
