import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils.ts';

export interface StatCardProps {
  label: string;
  value: string;
  suffix?: string; // "개", "%" 같은 보조 텍스트
  valueClassName?: string; // 값에만 적용할 클래스 (예: 기간 지났을때 빨간색 표기)
}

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
