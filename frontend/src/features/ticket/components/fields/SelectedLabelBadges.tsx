import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Label } from '@/features/label/types';

interface SelectedLabelBadgesProps {
  labels: Label[];
  onRemove: (id: number) => void;
}

// 필드 아래에 보이는 선택된 라벨 목록 (x 버튼으로 제거)
export const SelectedLabelBadges = ({
  labels,
  onRemove,
}: SelectedLabelBadgesProps) => {
  if (labels.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {labels.map((label) => (
        <Badge key={label.id} variant="outline" className="gap-1">
          <span className="size-2" style={{ backgroundColor: label.color }} />
          {label.name}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onRemove(label.id)}
            className="hover:text-destructive size-4 p-0 hover:bg-transparent"
            aria-label={`${label.name} 라벨 제거`}
          >
            <PixelIcon name="close" className="size-4" />
          </Button>
        </Badge>
      ))}
    </div>
  );
};
