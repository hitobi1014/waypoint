import { useEffect, type RefObject } from 'react';
import { isMac } from '@/lib/platform.ts';

/**
 * Cmd(mac)/Ctrl + Enter 로 폼을 제출한다. 입력란에 포커스가 없을 때도 동작하도록 window 에서 듣는다.
 * 폼 위에 열린 다이얼로그(포털)에서 누른 키는 무시한다.
 */
export const useSubmitShortcut = (
  formRef: RefObject<HTMLFormElement | null>,
  disabled: boolean,
) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // 한글 IME 조합 중에는 무시
      if (event.isComposing || event.key !== 'Enter') return;
      if (!(isMac ? event.metaKey : event.ctrlKey)) return;
      // 안쪽에서 이미 처리한 키 (라벨 생성 창 등)
      if (event.defaultPrevented) return;

      const form = formRef.current;
      const target = event.target as Node;
      if (!form || (target !== document.body && !form.contains(target))) return;

      event.preventDefault();
      if (!disabled && !event.repeat) form.requestSubmit();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [formRef, disabled]);
};
