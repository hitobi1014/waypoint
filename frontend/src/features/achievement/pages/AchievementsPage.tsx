import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChoiceChip } from '@/components/pixel/ChoiceChip.tsx';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { useAchievements } from '@/features/achievement/api/useAchievements.ts';
import { AchievementCard } from '@/features/achievement/components/AchievementCard.tsx';
import type { Achievement } from '@/features/achievement/types.ts';

const FILTERS = {
  all: { label: '전체', match: () => true },
  earned: { label: '획득', match: (a: Achievement) => !!a.earnedAt },
  progress: {
    label: '진행 중',
    match: (a: Achievement) => !a.earnedAt && !a.hidden,
  },
  hidden: { label: '숨김', match: (a: Achievement) => a.hidden },
};
type FilterKey = keyof typeof FILTERS;

const GRID = 'grid gap-4 md:grid-cols-2 xl:grid-cols-3';

/** 업적 도감 */
const AchievementsPage = () => {
  const { data, isPending, refetch } = useAchievements();
  const [filter, setFilter] = useState<FilterKey>('all');

  const renderBody = () => {
    if (isPending) return <Skeleton className="h-60" />;
    if (!data) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p>도감을 불러오지 못했습니다.</p>
          <Button variant="outline" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      );
    }

    const earned = data.filter(FILTERS.earned.match).length;
    const shown = data.filter(FILTERS[filter].match);

    return (
      <>
        <div className="flex items-center gap-4">
          <span className="shrink-0">
            {earned} / {data.length}
          </span>
          <PixelBar
            value={(earned / data.length) * 100}
            segments={data.length}
            label="도감 달성률"
            className="max-w-80 flex-1"
          />
        </div>

        <div role="group" aria-label="필터" className="flex flex-wrap gap-2">
          {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
            <ChoiceChip
              key={key}
              selected={filter === key}
              onClick={() => setFilter(key)}
            >
              {FILTERS[key].label}
            </ChoiceChip>
          ))}
        </div>

        {shown.length === 0 ? (
          <p className="text-muted-foreground">해당하는 업적이 없습니다.</p>
        ) : (
          <ul className={GRID}>
            {shown.map((achievement) => (
              <AchievementCard
                key={achievement.code}
                achievement={achievement}
              />
            ))}
          </ul>
        )}
      </>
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
        <h1 className="text-xl">도감</h1>
        <p className="text-muted-foreground">모은 업적과 보상</p>
      </header>
      {renderBody()}
    </div>
  );
};

export default AchievementsPage;
