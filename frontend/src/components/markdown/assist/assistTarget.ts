import { createContext, useContext } from 'react';

/** 키보드 위 서식 버튼이 하는 일 */
export type AssistAction =
  | 'outdent'
  | 'indent'
  | 'bullet'
  | 'ordered'
  | 'task'
  | 'heading'
  | 'bold'
  | 'code'
  | 'link';

export interface AssistState {
  /** 커서 위치에 이미 적용된 서식 */
  active: AssistAction[];
  /** 커서 위치에서 쓸 수 없는 버튼 */
  disabled: AssistAction[];
}

/** 지금 입력 중인 편집기. 서식 편집기와 원문 입력란이 같은 모양으로 알려준다 */
export interface AssistTarget {
  /** 내용이 같으면 같은 객체를 돌려준다 (useSyncExternalStore) */
  getState: () => AssistState;
  subscribe: (listener: () => void) => () => void;
  run: (action: Exclude<AssistAction, 'link'>) => void;
  setLink: (url: string) => void;
  removeLink: () => void;
  focus: () => void;
}

export interface AssistContextValue {
  target: AssistTarget | null;
  setTarget: (target: AssistTarget) => void;
  /** 포커스가 서식 버튼 줄로 옮겨 간 것이면 그대로 둔다 */
  clearTarget: (target: AssistTarget, movedTo?: EventTarget | null) => void;
}

/** 폼 안에서 편집기와 하단 바를 잇는다. MarkdownAssistProvider 밖에서는 null */
export const AssistContext = createContext<AssistContextValue | null>(null);

export const useAssist = () => useContext(AssistContext);

/** 서식 버튼 줄임을 표시하는 속성. 포커스가 이 안으로 옮겨 가면 입력이 끝난 것으로 보지 않는다 */
export const ASSIST_BAR_SELECTOR = '[data-markdown-assist]';

export const isInAssistBar = (element?: EventTarget | null) =>
  element instanceof Element && !!element.closest(ASSIST_BAR_SELECTOR);

/** 상태를 계산하는 함수를 감싸, 결과가 같으면 이전 객체를 돌려준다 */
export const memoizeState = (compute: () => AssistState) => {
  let key = '';
  let state: AssistState = { active: [], disabled: [] };
  return () => {
    const next = compute();
    const nextKey = JSON.stringify(next);
    if (nextKey !== key) {
      key = nextKey;
      state = next;
    }
    return state;
  };
};

/** 주소에 http 등이 없으면 https 를 붙인다. 빈 값이면 null */
export const normalizeUrl = (input: string) => {
  const url = input.trim();
  if (!url) return null;
  return /^([a-z][a-z\d+.-]*:|\/|#)/i.test(url) ? url : `https://${url}`;
};
