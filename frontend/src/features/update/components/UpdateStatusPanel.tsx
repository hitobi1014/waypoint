import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Button } from '@/components/ui/button.tsx';
import { toast } from '@/components/ui/toast.tsx';
import { useLatestBuild } from '@/features/update/api/useLatestBuild.ts';
import {
  reinstallApp,
  useAppUpdateStore,
} from '@/features/update/appUpdate.ts';
import { BUILD_ID } from '@/features/update/buildId.ts';
import { APP_VERSION } from '@/features/update/constants/releaseNotes.ts';

/** 현재 버전과 최신 여부. 최신이 아니면 직접 업데이트할 수 있다 */
export const UpdateStatusPanel = () => {
  const { data: latestBuild, isFetching, isError, refetch } = useLatestBuild();
  const isApplying = useAppUpdateStore((state) => state.phase === 'applying');
  const isOutdated = latestBuild !== undefined && latestBuild !== BUILD_ID;

  const handleUpdate = async () => {
    try {
      // 저장된 앱을 비우기 전에 서버에 연결되는지 다시 확인한다
      await refetch({ throwOnError: true });
      await reinstallApp();
    } catch {
      toast.add({
        type: 'error',
        priority: 'high',
        title: '업데이트하지 못했습니다',
        description: '인터넷 연결을 확인하고 다시 시도해 주세요',
      });
    }
  };

  const renderStatus = () => {
    if (isApplying) return '업데이트하는 중...';
    if (isError) return '최신 버전인지 확인하지 못했습니다';
    if (isOutdated) return '새 버전이 있습니다';
    if (latestBuild === undefined) return '확인하는 중...';
    return (
      <>
        <PixelIcon name="check" className="text-primary" />
        최신 버전입니다
      </>
    );
  };

  return (
    <PixelPanel
      title="현재 버전"
      bodyClassName="flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex flex-col gap-1">
        <p>
          {APP_VERSION}{' '}
          <span className="text-muted-foreground">({BUILD_ID})</span>
        </p>
        <p
          role="status"
          className="text-muted-foreground flex items-center gap-1"
        >
          {renderStatus()}
        </p>
      </div>
      {isError ? (
        <Button
          variant="outline"
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          다시 확인
        </Button>
      ) : (
        isOutdated && (
          <Button
            disabled={isApplying || isFetching}
            onClick={() => void handleUpdate()}
          >
            <PixelIcon name="download" />
            업데이트
          </Button>
        )
      )}
    </PixelPanel>
  );
};
