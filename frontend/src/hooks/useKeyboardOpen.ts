import { useEffect, useState } from 'react';
import { MIN_KEYBOARD_HEIGHT } from '@/hooks/useCaretAboveKeyboard.ts';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';

/**
 * 모바일: 화면 키보드가 열려 있는지.
 * 키보드가 열리면 화면 높이가 줄어드는 것(index.html 의 interactive-widget)으로 알아챈다.
 */
export const useKeyboardOpen = () => {
  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isMobile) return;
    let width = window.innerWidth;
    let fullHeight = window.innerHeight; // 키보드가 닫혀 있을 때의 높이

    const handleResize = () => {
      const { innerWidth, innerHeight } = window;
      const isRotated = innerWidth !== width;
      width = innerWidth;
      fullHeight = isRotated ? innerHeight : Math.max(fullHeight, innerHeight);
      setIsOpen(fullHeight - innerHeight > MIN_KEYBOARD_HEIGHT);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isMobile]);

  return isMobile && isOpen;
};
