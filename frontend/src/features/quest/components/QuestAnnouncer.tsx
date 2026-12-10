import { usePlayerStats } from '@/features/player/api/playerQueries.ts';
import { useAnnounceUnseen } from '@/features/player/hooks/useAnnounceUnseen.ts';
import { useAckQuests } from '@/features/quest/api/useQuests.ts';

/** 안 본 퀘스트 달성을 알린다. 레벨업과 업적 알림 다음에 뜬다 */
export const QuestAnnouncer = () => {
  const { data: stats } = usePlayerStats();
  const { mutate: ack } = useAckQuests();

  const ready =
    stats &&
    stats.unseenLevelUp === null &&
    stats.unseenAchievements.length === 0;

  useAnnounceUnseen({
    items: ready ? stats.unseenQuests : undefined,
    getKey: (item) => item.id,
    getTitle: (item) => `퀘스트 달성: ${item.name} +${item.rewardExp} EXP`,
    getGroupTitle: (items) =>
      `퀘스트 ${items.length}개 달성! +${items.reduce((sum, item) => sum + item.rewardExp, 0)} EXP`,
    action: { label: '퀘스트 보기', to: '/quests' },
    ack: (items) => ack(items.map((item) => item.id)),
  });

  return null;
};
