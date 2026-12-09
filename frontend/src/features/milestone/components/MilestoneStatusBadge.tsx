import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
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
            className="hover:bg-accent -ml-1.5 flex items-center gap-x-2 px-1.5 py-1 max-md:min-h-11"
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <div className={cn('h-2 w-2', config.badgeColor)} />
        <span className={cn('font-semibold', config.textColor)}>
          {config.label}
        </span>
        <PixelIcon
          name="chevron-down"
          className="text-muted-foreground size-4"
        />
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
                'h-2 w-2',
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
