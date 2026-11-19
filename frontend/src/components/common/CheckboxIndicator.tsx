import { Square, SquareCheck } from 'lucide-react';
import { cn } from '@/lib/utils.ts';

interface CheckboxIndicatorProps {
  checked: boolean;
  className?: string;
}

// 표시 전용 체크박스 아이콘 (CommandItem의 indicator로 사용: 선택/해제는 항목 자체가 처리한다)
// self-center: 항목이 items-start여도(여러 줄 내용) 아이콘은 세로 가운데에 둔다
export const CheckboxIndicator = ({
  checked,
  className,
}: CheckboxIndicatorProps) =>
  checked ? (
    <SquareCheck
      className={cn('text-primary self-center', className)}
      aria-hidden
    />
  ) : (
    <Square
      className={cn('text-muted-foreground self-center', className)}
      aria-hidden
    />
  );
