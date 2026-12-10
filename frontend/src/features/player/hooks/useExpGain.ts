import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/ui/toast.tsx';
import { playerStatsOptions } from '@/features/player/api/playerQueries.ts';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

export interface ExpGain {
  ticketId: number;
  amount: number;
}

const GAIN_VISIBLE_MS = 1500;

/**
 * 완료 저장 뒤 얻은 EXP. 저장 응답에 EXP 가 없어 누적값의 전후 차이로 구한다.
 * 저장을 보내기 전에 track(ticketId) 를 부르고, 돌려받은 함수를 성공 후에 부른다.
 * 모바일은 옮긴 카드가 화면 밖 컬럼에 있어 토스트로 알리고, 데스크톱은 gain 을 카드에 표시한다.
 */
export const useExpGain = () => {
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [gain, setGain] = useState<ExpGain | null>(null);

  useEffect(() => {
    if (gain == null) return;
    const timer = setTimeout(() => setGain(null), GAIN_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [gain]);

  const track = (ticketId: number) => {
    // 저장 전의 값을 지금 붙잡아 둔다
    const before = queryClient.getQueryData(
      playerStatsOptions.queryKey,
    )?.totalExp;

    return async () => {
      if (before === undefined) return;
      try {
        // 저장 훅의 무효화로 이미 조회 중이면 같은 요청의 결과를 받는다
        const after = await queryClient.fetchQuery({
          ...playerStatsOptions,
          staleTime: 0,
        });
        const amount = after.totalExp - before;
        if (amount <= 0) return;
        if (isMobile) toast.add({ type: 'success', title: `+${amount} EXP` });
        else setGain({ ticketId, amount });
      } catch {
        // 연출은 없어도 되는 정보라 조용히 넘어간다
      }
    };
  };

  return { gain, track };
};
