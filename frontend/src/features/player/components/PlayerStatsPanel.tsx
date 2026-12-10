import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';

export const PlayerStatsPanel = () => {
  const { data: stats, isPending } = usePlayerStats();

  const rows = stats && [
    ['누적 EXP', stats.totalExp.toLocaleString()],
    ['완료한 티켓', `${stats.completedTicketCount}개`],
    ['현재 연속', `${stats.currentStreak}일`],
    ['최장 연속', `${stats.longestStreak}일`],
  ];

  return (
    <PixelPanel title="통계">
      {isPending && <Skeleton className="h-24" />}
      {!isPending && !rows && <p>통계를 불러오지 못했습니다.</p>}
      {rows && (
        <dl className="flex flex-col gap-2">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </PixelPanel>
  );
};
