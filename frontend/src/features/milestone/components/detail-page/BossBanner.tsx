import { Boss } from '@/components/pixel/Boss.tsx';
import { PixelBar } from '@/components/pixel/PixelBar.tsx';
import type { Milestone } from '@/features/milestone/types.ts';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';

/** 마일스톤 = 보스, 남은 티켓 = HP. 연출을 끄거나 티켓이 없으면 숨긴다 */
export const BossBanner = ({ milestone }: { milestone: Milestone }) => {
  const { data: stats } = usePlayerStats();
  const { status, totalTickets, doneTickets } = milestone;

  if (!stats?.effectsEnabled || totalTickets === 0) return null;

  const cleared = status === 'DONE' || doneTickets === totalTickets;
  const hp = cleared ? 0 : totalTickets - doneTickets;

  return (
    <section
      aria-label="보스전"
      className="bg-card pixel-border flex items-center gap-4 p-4"
    >
      <Boss defeated={cleared} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <span className={cleared ? 'text-primary' : 'text-destructive'}>
            {cleared ? '보스 클리어!' : '보스전'}
          </span>
          <span className="text-muted-foreground">
            HP {hp} / {totalTickets}
          </span>
        </div>
        <PixelBar
          value={(hp / totalTickets) * 100}
          fillClassName="bg-tone-danger-solid"
          label="보스 HP"
        />
        {!cleared && (
          <p className="text-muted-foreground">
            티켓을 완료하면 HP가 줄어듭니다.
          </p>
        )}
      </div>
    </section>
  );
};
