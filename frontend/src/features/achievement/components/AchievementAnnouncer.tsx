import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/components/ui/toast.tsx';
import { useAckAchievements } from '@/features/achievement/api/useAchievements.ts';
import { usePlayerStats } from '@/features/player/api/playerQueries.ts';

/** 이보다 많으면 하나로 묶어 알린다 */
const MAX_TOASTS = 2;

/**
 * 안 본 업적을 토스트로 알리고 확인 처리한다. AppLayout 에 한 번만 둔다.
 * 레벨업 알림이 남아 있으면 기다린다 (순서: 레벨업 → 업적).
 */
export const AchievementAnnouncer = () => {
  const { data: stats } = usePlayerStats();
  const { mutate: ack } = useAckAchievements();
  const navigate = useNavigate();
  // 이미 알린 업적: 확인 처리가 끝나기 전의 재렌더에 다시 띄우지 않는다
  const announced = useRef(new Set<string>());

  const waiting = !stats || stats.unseenLevelUp !== null;
  const unseen = stats?.unseenAchievements;

  useEffect(() => {
    if (waiting || !unseen) return;
    const fresh = unseen.filter(({ code }) => !announced.current.has(code));
    if (fresh.length === 0) return;
    fresh.forEach(({ code }) => announced.current.add(code));

    const titles =
      fresh.length > MAX_TOASTS
        ? [`업적 ${fresh.length}개 달성!`]
        : fresh.map(({ name }) => `업적 달성: ${name}`);
    titles.forEach((title) => {
      const id = toast.add({
        type: 'success',
        title,
        actionProps: {
          children: '도감 보기',
          onClick: () => {
            toast.close(id);
            navigate('/achievements');
          },
        },
      });
    });
    ack(fresh.map(({ code }) => code));
  }, [waiting, unseen, ack, navigate]);

  return null;
};
