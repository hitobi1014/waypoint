import { cn } from '@/lib/utils.ts';
import { getContrastTextColor } from '@/lib/color.ts';

interface LabelBadgeProps {
  name: string;
  color: string;
  className?: string;
}

export const LabelBadge = ({ name, color, className }: LabelBadgeProps) => {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center px-2 py-0.5',
        className,
      )}
      style={{ backgroundColor: color, color: getContrastTextColor(color) }}
    >
      <span className="truncate">{name}</span>
    </span>
  );
};
