import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  AssistContext,
  isInAssistBar,
  type AssistContextValue,
  type AssistTarget,
} from './assistTarget';

/** 폼을 감싼다. 지금 입력 중인 마크다운 편집기를 하단 바(FormBottomBar)에 알려준다 */
export const MarkdownAssistProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [target, setTarget] = useState<AssistTarget | null>(null);
  // 편집기가 effect 에서 쓰므로 target 이 바뀌어도 같은 함수로 둔다
  const clearTarget = useCallback<AssistContextValue['clearTarget']>(
    (ended, movedTo) => {
      if (isInAssistBar(movedTo)) return;
      setTarget((current) => (current === ended ? null : current));
    },
    [],
  );
  const value = useMemo<AssistContextValue>(
    () => ({ target, setTarget, clearTarget }),
    [target, clearTarget],
  );

  return <AssistContext value={value}>{children}</AssistContext>;
};
