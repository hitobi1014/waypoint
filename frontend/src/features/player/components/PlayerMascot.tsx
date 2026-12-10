import type { ComponentProps } from 'react';
import { Mascot } from '@/components/pixel/Mascot.tsx';
import { getMascotStage } from '@/components/pixel/mascot/stages.ts';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';

/** 내 레벨의 진화 모습과 착용 아이템을 한 마스코트. 조회 전이나 실패 때는 기본 모습 */
export const PlayerMascot = (
  props: Omit<ComponentProps<typeof Mascot>, 'stage' | 'equipment'>,
) => {
  const { data: stats } = usePlayerStats();

  return (
    <Mascot
      {...props}
      stage={stats ? getMascotStage(stats.level) : 1}
      equipment={stats?.equipment}
    />
  );
};
