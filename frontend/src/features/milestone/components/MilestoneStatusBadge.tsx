import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx';
import {
  MILESTONE_STATUS_CONFIG,
  MILESTONE_STATUS_VALUES,
  type MilestoneStatus,
} from '@/features/milestone/constants/milestoneStatus.ts';
import { cn } from '@/lib/utils.ts';

interface MilestoneStatusBadgeProps {
  status: MilestoneStatus;
  onChange?: (status: MilestoneStatus) => void;
}

export const MilestoneStatusBadge = ({
  status,
  onChange,
}: MilestoneStatusBadgeProps) => {
  const config = MILESTONE_STATUS_CONFIG[status];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="마일스톤 상태 변경"
            className="hover:bg-foreground/5 -ml-1.5 flex cursor-pointer items-center gap-x-2 rounded-md px-1.5 py-1"
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <div className={cn('h-2 w-2 rounded-full', config.badgeColor)} />
        <span className={cn('text-xs font-semibold', config.textColor)}>
          {config.label}
        </span>
        <ChevronDown className="text-muted-foreground size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
        {MILESTONE_STATUS_VALUES.map((value) => (
          <DropdownMenuItem
            key={value}
            disabled={value === status}
            onClick={() => onChange?.(value)}
          >
            <div
              className={cn(
                'h-2 w-2 rounded-full',
                MILESTONE_STATUS_CONFIG[value].badgeColor,
              )}
            />
            {MILESTONE_STATUS_CONFIG[value].label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
