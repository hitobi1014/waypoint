import { Link } from 'react-router-dom';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { useWeeklyQuests } from '@/features/quest/api/useQuests.ts';
import { QuestItem } from '@/features/quest/components/QuestItem.tsx';
import { getRemainingLabel } from '@/features/quest/utils/weekLabel.ts';

/** 대시보드의 이번 주 퀘스트. 조회 전이나 실패 때는 자리를 차지하지 않는다 */
export const DashboardQuests = () => {
  const { data } = useWeeklyQuests();

  if (!data) return null;

  return (
    <PixelPanel
      title="이번 주 퀘스트"
      className="mb-6"
      actions={
        <Link to="/quests" className="text-muted-foreground hover:underline">
          {getRemainingLabel(data.weekEnd)} ›
        </Link>
      }
    >
      <ul className="grid gap-3 md:grid-cols-3">
        {data.quests.map((quest) => (
          <QuestItem key={quest.code} quest={quest} />
        ))}
      </ul>
    </PixelPanel>
  );
};
