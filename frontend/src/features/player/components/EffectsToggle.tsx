import { Switch } from '@/components/ui/switch.tsx';
import { toast } from '@/components/ui/toast.tsx';
import {
  usePlayerStats,
  useUpdatePlayerSettings,
} from '@/features/player/api/playerQueries.ts';
import { cn } from '@/lib/utils.ts';

/** 완료·레벨업 연출 켜기/끄기 */
export const EffectsToggle = ({ className }: { className?: string }) => {
  const { data: stats } = usePlayerStats();
  const updateSettings = useUpdatePlayerSettings();

  // 저장 중에는 방금 누른 값을 보여준다. 실패하면 서버 값으로 저절로 돌아간다
  const checked = updateSettings.isPending
    ? updateSettings.variables.effectsEnabled
    : stats?.effectsEnabled;

  return (
    <label
      className={cn(
        'flex min-h-11 items-center justify-between gap-4',
        className,
      )}
    >
      완료·레벨업 연출
      <Switch
        checked={checked ?? true}
        disabled={!stats || updateSettings.isPending}
        onCheckedChange={(effectsEnabled) =>
          updateSettings.mutate(
            { effectsEnabled },
            {
              onError: (error) =>
                toast.add({
                  type: 'error',
                  priority: 'high',
                  title: '설정 저장 실패',
                  description: error.message,
                }),
            },
          )
        }
      />
    </label>
  );
};
