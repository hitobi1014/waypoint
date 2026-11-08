import { Skeleton } from '@/components/ui/skeleton';

export const KanbanBoardSkeleton = () => {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {Array.from({ length: 5 }).map((_, columnIndex) => (
        <div key={columnIndex} className="flex flex-col gap-3">
          {/* 컬럼 헤더 스켈레톤 */}
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-4 w-6" />
          </div>

          {/* 카드 스켈레톤 (2-3개) */}
          <div className="flex flex-col gap-2">
            {Array.from({ length: 2 + (columnIndex % 2) }).map(
              (_, cardIndex) => (
                <div
                  key={cardIndex}
                  className="bg-card rounded-lg border p-3 shadow-sm"
                >
                  <Skeleton className="mb-2 h-4 w-3/4" />
                  <Skeleton className="mb-3 h-3 w-1/2" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              ),
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
