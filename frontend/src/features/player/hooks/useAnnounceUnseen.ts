import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/components/ui/toast.tsx';

/** 이보다 많으면 하나로 묶어 알린다 */
const MAX_TOASTS = 2;

interface AnnounceOptions<T> {
  /** 안 본 항목. 앞선 알림을 기다려야 하면 undefined 를 넘긴다 */
  items: T[] | undefined;
  getKey: (item: T) => string | number;
  getTitle: (item: T) => string;
  getGroupTitle: (items: T[]) => string;
  action: { label: string; to: string };
  /** 알린 항목의 확인 처리 */
  ack: (items: T[]) => void;
}

/** 안 본 항목을 토스트로 알리고 확인 처리한다 (업적, 퀘스트) */
export const useAnnounceUnseen = <T>(options: AnnounceOptions<T>) => {
  const navigate = useNavigate();
  // 이미 알린 항목: 확인 처리가 끝나기 전의 재렌더에 다시 띄우지 않는다
  const announced = useRef(new Set<string | number>());

  useEffect(() => {
    const { items, getKey, getTitle, getGroupTitle, action, ack } = options;
    const fresh = items?.filter((item) => !announced.current.has(getKey(item)));
    if (!fresh || fresh.length === 0) return;
    fresh.forEach((item) => announced.current.add(getKey(item)));

    const titles =
      fresh.length > MAX_TOASTS ? [getGroupTitle(fresh)] : fresh.map(getTitle);
    titles.forEach((title) => {
      const id = toast.add({
        type: 'success',
        title,
        actionProps: {
          children: action.label,
          onClick: () => {
            toast.close(id);
            navigate(action.to);
          },
        },
      });
    });
    ack(fresh);
  });
};
