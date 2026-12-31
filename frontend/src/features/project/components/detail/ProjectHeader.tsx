import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { cn } from '@/lib/utils.ts';

interface ProjectHeaderProps {
  /** 뒤로가기 링크 라벨 */
  backLabel: string;
  /** 뒤로가기 이동 경로 */
  backTo: string;
  /** 제목 (h1) */
  title: string;
  /** 제목 우측 영역 (뱃지 등) */
  titleAddon?: ReactNode;
  /** 우측 액션 영역 (버튼 등) */
  actions?: ReactNode;
  /** 모바일에서 액션을 제목 옆이 아니라 맨 윗줄(뒤로가기 링크 오른쪽 끝)에 둔다 */
  mobileActionsOnTop?: boolean;
}

export const ProjectHeader = ({
  backLabel,
  backTo,
  title,
  titleAddon,
  actions,
  mobileActionsOnTop = false,
}: ProjectHeaderProps) => {
  return (
    <header
      className={cn(
        mobileActionsOnTop &&
          'max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-3 max-md:gap-y-2',
      )}
    >
      <Link
        to={backTo}
        className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-2"
      >
        <PixelIcon name="arrow-left" className="size-4" />
        {backLabel}
      </Link>
      {/* contents: 모바일에서 제목과 액션을 위 격자에 따로 놓는다 */}
      <div
        className={cn(
          'flex items-center justify-between',
          mobileActionsOnTop && 'max-md:contents',
        )}
      >
        <div
          className={cn(
            'flex items-center gap-2',
            mobileActionsOnTop && 'max-md:col-span-2 max-md:row-start-2',
          )}
        >
          <h1 className="text-foreground text-xl">{title}</h1>
          {titleAddon}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
};
