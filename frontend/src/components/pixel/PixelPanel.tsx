import type { ReactNode } from 'react';
import { cn } from '@/lib/utils.ts';

interface PixelPanelProps {
  /** 있으면 상단에 RPG 창 제목 바가 생긴다 */
  title?: ReactNode;
  /** 제목 바 오른쪽 (링크, 버튼 등) */
  actions?: ReactNode;
  /** 강조 패널: 테두리 4px + 민트 */
  tone?: 'default' | 'accent';
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** RPG 메뉴창 같은 패널. 테두리는 pixel-border(box-shadow) 유틸이 그린다. */
export function PixelPanel({
  title,
  actions,
  tone = 'default',
  className,
  bodyClassName,
  children,
}: PixelPanelProps) {
  return (
    <section
      className={cn(
        'bg-card text-card-foreground pixel-border pixel-drop flex flex-col',
        tone === 'accent' && 'pixel-border-mint pixel-border-thick pixel-glow',
        className,
      )}
    >
      {(title || actions) && (
        <header className="bg-px-inset border-px-line flex items-center justify-between gap-4 border-b-2 px-4 py-2">
          <h2 className="text-primary flex items-center gap-2 text-base">
            <span aria-hidden className="bg-primary size-2 shrink-0" />
            {title}
          </h2>
          {actions}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}
