import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { PixelState } from '@/components/pixel/PixelState.tsx';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import {
  useFeedbackCounts,
  useFeedbackList,
} from '@/features/feedback/api/useFeedback.ts';
import { useFeedbackChannel } from '@/features/feedback/api/useFeedbackChannel.ts';
import { FeedbackChannelPanel } from '@/features/feedback/components/FeedbackChannelPanel.tsx';
import { FeedbackDetailDialog } from '@/features/feedback/components/FeedbackDetailDialog.tsx';
import { FeedbackList } from '@/features/feedback/components/FeedbackList.tsx';
import { FeedbackStatusFilter } from '@/features/feedback/components/FeedbackStatusFilter.tsx';
import type { FeedbackStatus } from '@/features/feedback/constants/feedback.ts';
import type { Feedback } from '@/features/feedback/types.ts';
import { parseId } from '@/utils/parseId.ts';

const FeedbackPage = () => {
  const projectId = parseId(useParams().projectId)!; // 상위 ProjectLayout 이 확인한다
  const [status, setStatus] = useState<FeedbackStatus | null>(null);
  // 상태를 바꾸면 거른 목록에서 빠질 수 있어, 열어 둔 의견은 목록과 따로 들고 있는다
  const [selected, setSelected] = useState<Feedback | null>(null);
  const channel = useFeedbackChannel(projectId);
  const counts = useFeedbackCounts(projectId);
  const list = useFeedbackList(projectId, status);
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];

  const renderList = () => {
    if (list.isLoading) return <Skeleton className="h-64" />;
    if (list.isError && items.length === 0) {
      return <PixelState state="error" title="의견을 불러오지 못했습니다." />;
    }
    if (items.length === 0) {
      return (
        <PixelState
          state="empty"
          title={
            status ? '이 상태의 의견이 없습니다.' : '받은 의견이 없습니다.'
          }
        />
      );
    }
    return (
      <>
        <FeedbackList items={items} onSelect={setSelected} />
        {list.hasNextPage && (
          <Button
            variant="outline"
            className="self-center"
            disabled={list.isFetchingNextPage}
            onClick={() => list.fetchNextPage()}
          >
            더 보기
          </Button>
        )}
      </>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {channel.isLoading && <Skeleton className="h-28" />}
      {channel.isError && (
        <PixelState
          state="error"
          title="의견 받기 설정을 불러오지 못했습니다."
        />
      )}
      {channel.data && (
        <FeedbackChannelPanel projectId={projectId} channel={channel.data} />
      )}
      <FeedbackStatusFilter
        counts={counts.data}
        value={status}
        onChange={setStatus}
      />
      {renderList()}
      <FeedbackDetailDialog
        feedback={selected}
        onChange={setSelected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};

export default FeedbackPage;
