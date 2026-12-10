import { ITEM_SLOT, type ItemSlot } from '@/components/pixel/mascot/items.ts';
import type { Achievement } from '@/features/achievement/types.ts';
import type { UpdateEquipmentRequest } from '@/features/player/types.ts';

export interface EquipmentOption {
  value: string;
  name: string;
  locked: boolean;
  /** 잠긴 항목을 얻는 방법 */
  hint: string;
}

const SLOT_LABEL: Record<ItemSlot, string> = {
  head: '머리',
  face: '얼굴',
  hand: '손',
};

interface EquipmentGroup {
  key: keyof UpdateEquipmentRequest;
  label: string;
  options: EquipmentOption[];
}

/** 칭호는 획득한 것만, 아이템은 못 얻은 것도 잠긴 채로 보여준다 */
export const getEquipmentOptions = (
  achievements: Achievement[],
): EquipmentGroup[] => {
  const titles = achievements.flatMap(({ code, earnedAt, reward }) =>
    earnedAt && reward?.type === 'TITLE'
      ? [{ value: code, name: reward.name, locked: false, hint: '' }]
      : [],
  );

  const items = (slot: ItemSlot) =>
    achievements.flatMap(({ earnedAt, reward, description }) =>
      reward?.type === 'ITEM' && ITEM_SLOT[reward.itemCode] === slot
        ? [
            {
              value: reward.itemCode,
              name: reward.name,
              locked: !earnedAt,
              hint: description,
            },
          ]
        : [],
    );

  return [
    { key: 'titleCode', label: '칭호', options: titles },
    ...(['head', 'face', 'hand'] as const).map((slot) => ({
      key: slot,
      label: SLOT_LABEL[slot],
      options: items(slot),
    })),
  ];
};
