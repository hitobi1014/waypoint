import { useAckAchievements } from '@/features/achievement/api/useAchievements.ts';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';
import { useAnnounceUnseen } from '@/features/player/hooks/useAnnounceUnseen.ts';

/**
 * 안 본 업적을 알린다. AppLayout 에 한 번만 둔다.
 * 레벨업 알림이 남아 있으면 기다린다 (순서: 레벨업 → 업적 → 퀘스트).
 */
export const AchievementAnnouncer = () => {
  const { data: stats } = usePlayerStats();
  const { mutate: ack } = useAckAchievements();

  useAnnounceUnseen({
    items:
      stats && stats.unseenLevelUp === null
        ? stats.unseenAchievements
        : undefined,
    getKey: (item) => item.code,
    getTitle: (item) => `업적 달성: ${item.name}`,
    getGroupTitle: (items) => `업적 ${items.length}개 달성!`,
    action: { label: '도감 보기', to: '/achievements' },
    ack: (items) => ack(items.map((item) => item.code)),
  });

  return null;
};
