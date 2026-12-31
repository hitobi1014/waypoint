import { cn } from '@/lib/utils.ts';

interface NewFeedbackCountProps {
  /** 0 이거나 아직 모르면 아무것도 그리지 않는다 */
  count?: number;
  /** 숫자만으로 뜻을 알기 어려운 곳에서는 "새 의견"도 보여 준다 */
  showLabel?: boolean;
  className?: string;
}

/** 아직 확인하지 않은 의견 수. 메뉴, 프로젝트 목록, 의견 탭이 같은 모양을 쓴다 */
export const NewFeedbackCount = ({
  count,
  showLabel = false,
  className,
}: NewFeedbackCountProps) =>
  count ? (
    <span
      className={cn(
        'bg-primary text-primary-foreground shrink-0 px-1 leading-5 whitespace-nowrap',
        className,
      )}
    >
      <span className={cn(!showLabel && 'sr-only')}>새 의견 </span>
      {count > 99 ? '99+' : count}
    </span>
  ) : null;
