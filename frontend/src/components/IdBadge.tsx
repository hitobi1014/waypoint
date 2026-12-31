import { Badge } from '@/components/ui/badge.tsx';
import { cn } from '@/lib/utils.ts';

interface IdBadgeProps {
  /** 프로젝트 키(WAY) 또는 티켓 번호(WAY-12) */
  value: string;
  className?: string;
}

// 제목보다 눈에 띄지 않도록 흐린 색으로 작게 표시한다
export const IdBadge = ({ value, className }: IdBadgeProps) => (
  <Badge
    variant="outline"
    className={cn('text-muted-foreground h-5 px-1.5 py-0', className)}
  >
    {value}
  </Badge>
);
