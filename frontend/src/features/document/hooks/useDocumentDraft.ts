import { useCallback, useEffect, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { DocumentFormValues } from '@/features/document/schemas/documentSchema.ts';
import {
  readDraft,
  removeDraft,
  writeDraft,
} from '@/features/document/utils/draftStorage.ts';

interface UseDocumentDraftOptions {
  form: UseFormReturn<DocumentFormValues>;
  storageKey: string;
  version: number | null;
  /** 화면을 처음 열었을 때의 값. 이것과 같으면 저장해 둘 것이 없다 */
  initialValues: DocumentFormValues;
}

const isSame = (a: DocumentFormValues, b: DocumentFormValues) =>
  a.title === b.title &&
  a.content === b.content &&
  a.milestoneId === b.milestoneId &&
  a.labelIds.join() === b.labelIds.join();

export const useDocumentDraft = ({
  form,
  storageKey,
  version,
  initialValues,
}: UseDocumentDraftOptions) => {
  // 되살릴지 버릴지 아직 고르지 않은 이전 임시 저장
  const [pending, setPending] = useState(() => {
    const draft = readDraft(storageKey);
    return draft && !isSame(draft.values, initialValues) ? draft : null;
  });
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const stoppedRef = useRef(false);
  const writtenRef = useRef(false);

  // 입력할 때마다 바로 저장한다. 세션 만료로 화면이 갑자기 사라져도 남아야 한다
  useEffect(() => {
    // 고르기 전에 저장하면 이전 임시 저장을 덮어쓴다
    if (pending) return;

    return form.subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        if (stoppedRef.current) return;

        if (isSame(values, initialValues)) {
          // 이번에 쓴 것을 원래대로 되돌린 경우
          if (writtenRef.current) removeDraft(storageKey);
          writtenRef.current = false;
          setSavedAt(null);
          return;
        }
        const now = new Date().toISOString();
        const ok = writeDraft(storageKey, { values, version, savedAt: now });
        writtenRef.current = ok;
        setSavedAt(ok ? now : null);
        setFailed(!ok);
      },
    });
  }, [form, pending, storageKey, version, initialValues]);

  const discard = () => {
    removeDraft(storageKey);
    setPending(null);
  };

  /** 이전 임시 저장을 폼에 되살린 뒤 */
  const accept = () => {
    writtenRef.current = true;
    setPending(null);
  };

  /** 서버 저장에 성공한 뒤. 이후에는 다시 쓰지 않는다 */
  const finish = useCallback(() => {
    stoppedRef.current = true;
    removeDraft(storageKey);
  }, [storageKey]);

  return { pending, savedAt, failed, accept, discard, finish };
};
