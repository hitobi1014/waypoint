import { cn } from '@/lib/utils.ts';
import { Badge } from '@/components/ui/badge.tsx';

interface CustomBadgeProps {
  label: string;
  className?: string;
}
export default function CustomBadge({ label, className }: CustomBadgeProps) {
  return (
    <Badge variant="outline" className={cn('rounded-sm font-bold', className)}>
      {label}
    </Badge>
  );
}
