// 글자가 줄바꿈되는 위치에 영향을 주는 속성들
const TEXT_LAYOUT_PROPERTIES = [
  'box-sizing',
  'padding',
  'border-width',
  'border-style',
  'font',
  'letter-spacing',
  'word-spacing',
  'line-height',
  'text-indent',
  'tab-size',
  'word-break',
  'overflow-wrap',
];

/** textarea 는 커서 좌표를 알려주지 않아, 같은 모양의 상자에 커서 앞 글자를 넣어 줄 위치를 잰다 */
const getTextareaCaretRect = (textarea: HTMLTextAreaElement) => {
  const style = getComputedStyle(textarea);
  const mirror = document.createElement('div');
  for (const property of TEXT_LAYOUT_PROPERTIES) {
    mirror.style.setProperty(property, style.getPropertyValue(property));
  }
  Object.assign(mirror.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: `${textarea.offsetWidth}px`,
    whiteSpace: 'pre-wrap',
    visibility: 'hidden',
  });
  mirror.textContent = textarea.value.slice(0, textarea.selectionEnd);
  const marker = document.createElement('span');
  marker.textContent = '\u200b';
  mirror.append(marker);
  document.body.append(mirror);
  const line = marker.getBoundingClientRect();
  const mirrorTop = mirror.getBoundingClientRect().top;
  mirror.remove();

  const top =
    textarea.getBoundingClientRect().top +
    (line.top - mirrorTop) -
    textarea.scrollTop;
  return new DOMRect(line.left, top, line.width, line.height);
};

const getSelectionRect = (editor: HTMLElement) => {
  const selection = window.getSelection();
  if (!selection?.focusNode || !editor.contains(selection.focusNode)) {
    return editor.getBoundingClientRect();
  }
  const { focusNode, focusOffset } = selection;
  const range = document.createRange();
  range.setStart(focusNode, focusOffset);
  const rect = [...range.getClientRects()].at(-1);
  if (rect) return rect;
  // 빈 줄에서는 커서의 좌표가 나오지 않는다. 그 줄의 요소로 대신한다
  const line =
    focusNode instanceof Element
      ? (focusNode.childNodes[focusOffset] ?? focusNode)
      : focusNode.parentElement;
  return (line instanceof Element ? line : editor).getBoundingClientRect();
};

/** 입력란에서 커서가 있는 줄의 화면 좌표. 한 줄 입력란은 입력란 전체로 본다 */
export const getCaretRect = (element: HTMLElement) => {
  if (element instanceof HTMLTextAreaElement) {
    return getTextareaCaretRect(element);
  }
  return element.isContentEditable
    ? getSelectionRect(element)
    : element.getBoundingClientRect();
};
