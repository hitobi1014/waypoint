import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { cn } from '@/lib/utils.ts';
import { format } from 'date-fns';

interface DateDisplayProps {
  date: Date | string | null | undefined;
  className?: string;
  emptyText?: string;
}

export default function DateDisplay({
  date,
  emptyText = '날짜 없음',
  className,
}: DateDisplayProps) {
  if (!date)
    return (
      <span
        className={cn(
          'text-muted-foreground flex items-center gap-1.5',
          className,
        )}
      >
        <PixelIcon name="calendar" className="size-4" />
        {emptyText}
      </span>
    );

  const parseDate = typeof date === 'string' ? new Date(date) : date;
  return (
    <span className={cn('flex items-center gap-1.5', className)}>
      <PixelIcon name="calendar" className="text-muted-foreground size-4" />
      {format(parseDate, 'yyyy/MM/dd')}
    </span>
  );
}
