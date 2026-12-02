import { Card, CardContent } from '@/components/ui/card';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { cn } from '@/lib/utils.ts';
import type { StatCardProps } from '@/features/project/types.ts';

// 스테이터스창: (아이콘) + 라벨 + 큰 숫자
export function StatCard({
  label,
  value,
  suffix,
  valueClassName,
  icon,
  iconClassName,
}: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-4">
        {icon && (
          <span className="bg-px-inset pixel-border pixel-border-strong flex size-12 shrink-0 items-center justify-center">
            <PixelIcon
              name={icon}
              className={cn('text-primary', iconClassName)}
            />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-muted-foreground truncate">{label}</p>
          <p className={cn('text-xl', valueClassName)}>
            {value}
            {suffix && (
              <span className="text-muted-foreground ml-1 text-base">
                {suffix}
              </span>
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
