import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useWeeklyQuests } from '@/features/quest/api/useQuests.ts';
import { QuestItem } from '@/features/quest/components/QuestItem.tsx';
import { WeeklyRecords } from '@/features/quest/components/WeeklyRecords.tsx';
import {
  getRemainingLabel,
  getWeekRange,
} from '@/features/quest/utils/weekLabel.ts';

const QuestsPage = () => {
  const { data, isPending, dataUpdatedAt, refetch } = useWeeklyQuests();

  const renderQuests = () => {
    if (isPending) return <Skeleton className="h-32" />;
    if (!data) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p>퀘스트를 불러오지 못했습니다.</p>
          <Button variant="outline" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground">
          {getWeekRange(data.weekStart, data.weekEnd)} ·{' '}
          {getRemainingLabel(data.weekEnd)}
        </p>
        <ul className="grid gap-3 lg:grid-cols-3">
          {data.quests.map((quest) => (
            <QuestItem key={quest.code} quest={quest} />
          ))}
        </ul>
        <p className="text-muted-foreground">
          달성하면 EXP를 바로 받습니다. 못 채운 퀘스트는 다음 주에 사라집니다.
        </p>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5 p-4 md:p-8">
      <Link
        to="/my"
        className="text-muted-foreground flex min-h-11 items-center gap-1 self-start md:hidden"
      >
        <PixelIcon name="arrow-left" />
        MY
      </Link>
      <header>
        <h1 className="text-xl">퀘스트</h1>
        <p className="text-muted-foreground">이번 주의 목표와 지난 기록</p>
      </header>
      <PixelPanel title="이번 주 퀘스트">{renderQuests()}</PixelPanel>
      <WeeklyRecords judgedAt={dataUpdatedAt} />
    </div>
  );
};

export default QuestsPage;
