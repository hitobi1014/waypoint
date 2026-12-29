import { useEffect, useRef } from 'react';

export interface Shortcut {
  /** 키보드의 자리(event.code). 글자로 비교하면 한글 입력 상태에서 눌리지 않는다 */
  code: string;
  /** 안내에 보여줄 키 */
  keyText: string;
  label: string;
  action: () => void;
}

const registered = new Set<() => Shortcut[]>();

/** 지금 떠 있는 화면들이 등록한 단축키 */
export const getPageShortcuts = () =>
  [...registered].flatMap((getShortcuts) => getShortcuts());

/**
 * 이 컴포넌트가 떠 있는 동안만 동작하는 한 글자 단축키를 등록한다.
 * 키 입력은 features/shortcut 의 Shortcuts 가 한 곳에서 듣고, 안내 시트에도 여기 등록한 목록이 나온다.
 */
export const usePageShortcuts = (shortcuts: Shortcut[]) => {
  const latestRef = useRef(shortcuts);

  useEffect(() => {
    latestRef.current = shortcuts;
  });

  useEffect(() => {
    const getShortcuts = () => latestRef.current;
    registered.add(getShortcuts);
    return () => {
      registered.delete(getShortcuts);
    };
  }, []);
};
