import { isMac } from '@/lib/platform.ts';

// 열린 창에서는 글자 키를 그 창이 쓴다 (선택 목록은 글자로 항목을 찾는다)
const OPEN_LAYER_SELECTOR = [
  'dialog-content',
  'alert-dialog-content',
  'sheet-content',
  'popover-content',
  'select-content',
  'dropdown-menu-content',
]
  .map((slot) => `[data-slot="${slot}"][data-open]`)
  .join(', ');

export const hasOpenLayer = () =>
  document.querySelector(OPEN_LAYER_SELECTOR) !== null;

/** 글자를 입력하는 칸인지. 마크다운 편집기(contenteditable)와, 글자로 값을 고르는 선택 상자도 포함한다 */
export const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.matches(
      'textarea, select, [role="combobox"], input:not([type="checkbox"], [type="radio"])',
    ));

/** Ctrl + K (mac 은 ⌘ + K) */
export const isMenuSearchKey = (event: KeyboardEvent) =>
  event.code === 'KeyK' &&
  (isMac ? event.metaKey : event.ctrlKey) &&
  !event.shiftKey &&
  !event.altKey;
