import { hasOpenLayer } from '@/features/shortcut/keyboard.ts';
import { isFormPath } from '@/layouts/navigation.ts';

const TEXT_INPUT_SELECTOR =
  'textarea, input:not([type="checkbox"], [type="radio"])';

const isEditingText = () => {
  const element = document.activeElement;
  return (
    element instanceof HTMLElement &&
    (element.isContentEditable || element.matches(TEXT_INPUT_SELECTOR))
  );
};

/** 지금 새로고침하면 쓰던 내용이나 하던 동작이 사라지는지 */
export const isUserBusy = () =>
  isFormPath(window.location.pathname) ||
  isEditingText() ||
  hasOpenLayer() ||
  document.querySelector('[data-unsaved], [data-dnd-dragging]') !== null;
