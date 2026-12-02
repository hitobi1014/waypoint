import { Skeleton } from '@/components/ui/skeleton.tsx';
import { Button } from '@/components/ui/button.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { PixelState } from '@/components/pixel/PixelState.tsx';

interface DashboardWidgetProps {
  title: string;
  action?: React.ReactNode; // 우상단 링크
  isPending: boolean;
  isError: boolean;
  onRetry: () => void; // query의 refetch
  isEmpty: boolean;
  emptyMessage: string;
  children: React.ReactNode;
}

const DefaultSkeleton = () => {
  return (
    <div className="flex flex-col gap-y-4">
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
    </div>
  );
};

export const DashboardWidget = ({
  title,
  action,
  isPending,
  isError,
  onRetry,
  isEmpty,
  emptyMessage,
  children,
}: DashboardWidgetProps) => {
  const renderBody = () => {
    if (isPending) return <DefaultSkeleton />;
    if (isError)
      return (
        <PixelState
          state="error"
          title="데이터를 불러오지 못했습니다."
          action={
            <Button variant="outline" onClick={onRetry}>
              다시 시도
            </Button>
          }
        />
      );
    if (isEmpty) return <PixelState state="empty" title={emptyMessage} />;
    return children;
  };

  return (
    <PixelPanel title={title} actions={action}>
      {renderBody()}
    </PixelPanel>
  );
};
