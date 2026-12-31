import { useEffect } from 'react';
import { useIsMobile } from '@/hooks/useMediaQuery.ts';
import { getCaretRect } from '@/lib/caretRect.ts';

// 주소창이 접히고 펴지는 정도의 높이 변화는 키보드로 보지 않는다
export const MIN_KEYBOARD_HEIGHT = 150;
// 커서 줄과 스크롤 영역 끝 사이의 간격
const GAP = 24;

const TEXT_INPUT_SELECTOR =
  'textarea, input:not([type="checkbox"], [type="radio"])';

const getFocusedTextInput = () => {
  const element = document.activeElement;
  if (!(element instanceof HTMLElement)) return null;
  if (!element.isContentEditable && !element.matches(TEXT_INPUT_SELECTOR)) {
    return null;
  }
  // 버튼에 붙어 뜨는 선택창의 검색란은 선택창이 위치를 정한다 (LabelField 등)
  return element.closest('[data-slot="popover-content"]') ? null : element;
};

const findScroller = (element: HTMLElement) => {
  let parent = element.parentElement;
  while (parent) {
    if (
      /auto|scroll/.test(getComputedStyle(parent).overflowY) &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
};

const alignCaret = () => {
  const input = getFocusedTextInput();
  const scroller = input && findScroller(input);
  if (!scroller) return;
  const bottom = scroller.getBoundingClientRect().bottom - GAP;
  scroller.scrollTop += getCaretRect(input).bottom - bottom;
};

/**
 * 모바일: 키보드가 열릴 때와 열린 채 다른 입력란으로 옮길 때, 커서가 있는 줄을 키보드 바로 위로 스크롤한다.
 * 키보드가 열리면 화면 높이가 줄어드는 것(index.html 의 interactive-widget)으로 키보드를 알아챈다.
 * 입력 중에 줄이 늘어나는 것은 브라우저가 따라 스크롤한다.
 */
export const useCaretAboveKeyboard = () => {
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!isMobile) return;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let fullHeight = height; // 키보드가 닫혀 있을 때의 높이
    let frame = 0;

    const isKeyboardOpen = () => fullHeight - height > MIN_KEYBOARD_HEIGHT;
    // 줄어든 화면과 새 커서 위치가 반영된 뒤에 잰다
    const scheduleAlign = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(alignCaret);
    };

    const handleResize = () => {
      const isShrunk = window.innerHeight < height;
      const isRotated = window.innerWidth !== width;
      width = window.innerWidth;
      height = window.innerHeight;
      fullHeight = isRotated ? height : Math.max(fullHeight, height);
      if (isShrunk && isKeyboardOpen()) scheduleAlign();
    };
    const handleFocusIn = () => {
      if (isKeyboardOpen()) scheduleAlign();
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('focusin', handleFocusIn);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [isMobile]);
};
