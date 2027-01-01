import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTicketUIStore } from '@/features/ticket/store.ts';

interface SubtaskToggleProps {
  /** 검색 중에는 스위치와 상관없이 서브태스크도 찾으므로, 켜진 채로 잠근다 */
  isSearching: boolean;
}

export const SubtaskToggle = ({ isSearching }: SubtaskToggleProps) => {
  const { showSubtasks, setShowSubtasks } = useTicketUIStore();

  return (
    <Label
      className="h-10 whitespace-nowrap"
      title={isSearching ? '검색 중에는 서브태스크도 함께 찾습니다' : undefined}
    >
      <Switch
        checked={isSearching || showSubtasks}
        disabled={isSearching}
        onCheckedChange={setShowSubtasks}
      />
      서브태스크 표시
    </Label>
  );
};
