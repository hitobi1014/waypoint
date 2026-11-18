import { X } from 'lucide-react';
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
        <Badge key={label.id} variant="outline" className="gap-1 rounded-full">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: label.color }}
          />
          {label.name}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onRemove(label.id)}
            className="hover:text-destructive h-4 w-4 p-0 hover:bg-transparent"
            aria-label={`${label.name} 라벨 제거`}
          >
            <X className="h-3 w-3" />
          </Button>
        </Badge>
      ))}
    </div>
  );
};
