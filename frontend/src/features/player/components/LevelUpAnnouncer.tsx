import { useEffect, useRef, useState } from 'react';
import { getMascotStage } from '@/components/pixel/mascot/stages.ts';
import { toast } from '@/components/ui/toast.tsx';
import {
  useAckLevelUp,
  usePlayerStats,
} from '@/features/player/api/playerQueries.ts';
import { LevelUpDialog } from '@/features/player/components/LevelUpDialog.tsx';

/**
 * 안 본 레벨업(unseenLevelUp)을 알린다. AppLayout 에 한 번만 둔다.
 * 진화 단계가 바뀌면 창(닫을 때 확인 처리), 아니면 토스트(바로 확인 처리).
 */
export const LevelUpAnnouncer = () => {
  const { data: stats } = usePlayerStats();
  const { mutate: ack } = useAckLevelUp();
  // 창을 닫은 레벨: 서버의 확인 처리를 기다리지 않고 바로 닫는다
  const [closedLevel, setClosedLevel] = useState<number | null>(null);
  // 토스트를 이미 띄운 레벨: 화면에 그리지 않는 값이라 ref
  const toastedLevel = useRef<number | null>(null);

  const levelUp = stats?.unseenLevelUp;
  const toLevel = levelUp?.toLevel;
  const evolved =
    levelUp != null &&
    getMascotStage(levelUp.fromLevel) !== getMascotStage(levelUp.toLevel);

  useEffect(() => {
    if (toLevel == null || evolved) return;
    // StrictMode 의 이중 실행이나 재렌더에도 한 번만 띄운다
    if (toastedLevel.current === toLevel) return;
    toastedLevel.current = toLevel;
    toast.add({ type: 'success', title: `LV ${toLevel} 달성!` });
    ack(toLevel);
  }, [toLevel, evolved, ack]);

  if (!stats || !evolved || toLevel == null || toLevel === closedLevel) {
    return null;
  }

  return (
    <LevelUpDialog
      level={toLevel}
      stage={getMascotStage(toLevel)}
      effectsEnabled={stats.effectsEnabled}
      equipment={stats.equipment}
      onClose={() => {
        setClosedLevel(toLevel);
        ack(toLevel);
      }}
    />
  );
};
