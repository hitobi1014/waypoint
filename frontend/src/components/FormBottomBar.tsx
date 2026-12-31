import type { ReactNode } from 'react';
import { MarkdownAssistBar } from '@/components/markdown/assist/MarkdownAssistBar.tsx';
import { useAssist } from '@/components/markdown/assist/assistTarget.ts';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen.ts';
import { cn } from '@/lib/utils.ts';

interface FormBottomBarProps {
  isSubmitting: boolean;
  /** 취소/저장 버튼 */
  children: ReactNode;
  className?: string;
}

/**
 * 모바일 폼의 하단 고정 바. 스크롤 영역 밖에 두어야 입력 중인 줄이 바에 가려지지 않는다.
 * 키보드가 열리면 화면 높이가 줄어(index.html 의 interactive-widget) 바도 키보드 위로 따라 올라온다.
 * 마크다운을 입력하는 동안에는 취소/저장 대신 서식 버튼 줄을 보여준다.
 */
export const FormBottomBar = ({
  isSubmitting,
  children,
  className,
}: FormBottomBarProps) => {
  const assist = useAssist();
  const isKeyboardOpen = useKeyboardOpen();
  const target = isKeyboardOpen ? assist?.target : null;

  return (
    <div
      className={cn('bg-card border-px-line shrink-0 border-t-2', className)}
    >
      {assist && target ? (
        <MarkdownAssistBar
          target={target}
          isSubmitting={isSubmitting}
          onBlurOutside={(movedTo) => assist.clearTarget(target, movedTo)}
        />
      ) : (
        <div className="px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {children}
        </div>
      )}
    </div>
  );
};
