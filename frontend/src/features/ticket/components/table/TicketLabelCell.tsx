import type { Label } from '@/features/label/types.ts';
import { LabelBadge } from '@/features/label/components/LabelBadge.tsx';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip.tsx';

interface TicketLabelCellProps {
  labels: Label[];
}

export const TicketLabelCell = ({ labels }: TicketLabelCellProps) => {
  if (labels.length === 0) return '-';

  // 1개까지만 보여주고 나머지는 +N 배지로 줄이고, hover 시 나머지 라벨을 보여준다
  const [displayFirstLabel, ...restLabels] = labels;
  return (
    <div className="flex items-center gap-1">
      {/* 긴 이름은 LabelBadge 내부 truncate가 동작하도록 폭을 제한한다 */}
      <div className="max-w-32 min-w-0">
        <LabelBadge
          name={displayFirstLabel.name}
          color={displayFirstLabel.color}
        />
      </div>
      {restLabels.length > 0 && (
        <Tooltip>
          <TooltipTrigger
            delay={0}
            render={
              <span className="bg-muted text-muted-foreground shrink-0 cursor-default rounded-full px-2 py-0.5 text-xs font-medium" />
            }
          >
            +{restLabels.length}
          </TooltipTrigger>
          <TooltipContent className="flex-wrap">
            {restLabels.map((label) => (
              <LabelBadge
                key={label.id}
                name={label.name}
                color={label.color}
              />
            ))}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
};
