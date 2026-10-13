import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils.ts';
import type { StatCardProps } from '@/features/project/types.ts';

export function StatCard({
  label,
  value,
  suffix,
  valueClassName,
}: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-muted-foreground text-xs">{label}</p>
        <p className={cn('text-2xl font-bold', valueClassName)}>
          {value}
          {suffix && (
            <span className="text-muted-foreground ml-1 text-sm font-normal">
              {suffix}
            </span>
          )}
        </p>
      </CardContent>
    </Card>
  );
}
