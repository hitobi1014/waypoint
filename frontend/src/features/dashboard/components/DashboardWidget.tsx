import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button.tsx';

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

// 에러/빈 값 공통 틀. min-h-56은 DefaultSkeleton 높이와 같아 상태가 바뀌어도 카드가 출렁이지 않는다
const StateBox = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-center">
      {children}
    </div>
  );
};

const ErrorContent = ({ onRetry }: { onRetry: () => void }) => {
  return (
    <StateBox>
      <p role="alert" className="text-destructive text-sm">
        데이터를 불러오지 못했습니다.
      </p>
      <Button variant="outline" onClick={onRetry}>
        다시 시도
      </Button>
    </StateBox>
  );
};

const EmptyContent = ({ message }: { message: string }) => {
  return (
    <StateBox>
      <div className="bg-tone-navy text-tone-navy-ink flex size-11 items-center justify-center rounded-full">
        <Check className="size-5" aria-hidden="true" />
      </div>
      <p className="text-muted-foreground text-sm">{message}</p>
    </StateBox>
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
    if (isError) return <ErrorContent onRetry={onRetry} />;
    if (isEmpty) return <EmptyContent message={emptyMessage} />;
    return children;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="mb-0 self-center text-base">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent>{renderBody()}</CardContent>
    </Card>
  );
};
