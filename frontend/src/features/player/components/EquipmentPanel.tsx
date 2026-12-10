import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { toast } from '@/components/ui/toast.tsx';
import { useAchievements } from '@/features/achievement/api/useAchievements.ts';
import {
  usePlayerStats,
  useUpdateEquipment,
} from '@/features/player/api/playerQueries.ts';
import { EquipmentRow } from '@/features/player/components/EquipmentRow.tsx';
import type { UpdateEquipmentRequest } from '@/features/player/types.ts';
import { getEquipmentOptions } from '@/features/player/utils/equipmentOptions.ts';

/** 칭호와 아이템 착용. 고를 수 있는 것은 도감의 보상에서 만든다 */
export const EquipmentPanel = () => {
  const { data: stats, isPending: statsPending } = usePlayerStats();
  const { data: achievements, isPending: listPending } = useAchievements();
  const update = useUpdateEquipment();

  const renderBody = () => {
    if (statsPending || listPending) return <Skeleton className="h-44" />;
    if (!stats || !achievements) return <p>꾸미기를 불러오지 못했습니다.</p>;

    // 저장 중에는 방금 고른 값을 보여준다. 실패하면 서버 값으로 저절로 돌아간다
    const current: UpdateEquipmentRequest = update.isPending
      ? update.variables
      : { titleCode: stats.title?.code ?? null, ...stats.equipment };

    const select = (key: keyof UpdateEquipmentRequest, value: string | null) =>
      update.mutate(
        { ...current, [key]: value },
        {
          onError: (error) =>
            toast.add({
              type: 'error',
              priority: 'high',
              title: '착용 저장 실패',
              description: error.message,
            }),
        },
      );

    return (
      <div className="flex flex-col gap-4">
        {getEquipmentOptions(achievements).map(({ key, label, options }) => (
          <EquipmentRow
            key={key}
            label={label}
            // 머리를 비우면 진화 장식이 보인다
            emptyLabel={key === 'head' ? '진화 모습' : '없음'}
            options={options}
            value={current[key]}
            disabled={update.isPending}
            onSelect={(value) => select(key, value)}
          />
        ))}
        <p className="text-muted-foreground">
          흐린 아이템은 도감의 업적으로 얻습니다.
        </p>
      </div>
    );
  };

  return <PixelPanel title="꾸미기">{renderBody()}</PixelPanel>;
};
