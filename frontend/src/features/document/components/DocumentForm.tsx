import { useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { FormBottomBar } from '@/components/FormBottomBar.tsx';
import { MarkdownAssistProvider } from '@/components/markdown/assist/MarkdownAssistProvider.tsx';
import { SubmitShortcutHint } from '@/components/SubmitShortcutHint.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast.tsx';
import { useMe } from '@/features/auth/api/useAuth.ts';
import {
  useCreateDocument,
  useUpdateDocument,
} from '@/features/document/api/useDocuments.ts';
import { ConflictDialog } from '@/features/document/components/ConflictDialog.tsx';
import { DocumentFormFields } from '@/features/document/components/DocumentFormFields.tsx';
import { DraftBanner } from '@/features/document/components/DraftBanner.tsx';
import { LeaveConfirmDialog } from '@/features/document/components/LeaveConfirmDialog.tsx';
import { useDocumentDraft } from '@/features/document/hooks/useDocumentDraft.ts';
import { useLeaveWarning } from '@/features/document/hooks/useLeaveWarning.ts';
import {
  documentSchema,
  type DocumentFormValues,
} from '@/features/document/schemas/documentSchema.ts';
import { draftKey } from '@/features/document/utils/draftStorage.ts';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';
import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';
import { ApiError } from '@/lib/api.ts';
import { SUBMIT_KEYS } from '@/lib/platform.ts';
import { formatDisplayDate } from '@/utils/dateUtils.ts';

interface DocumentFormProps {
  projectId: number;
  /** 수정이면 대상 문서의 id 와 불러온 버전 */
  target?: { id: number; version: number };
  initialValues: DocumentFormValues;
  backPath: string;
  /** 버전 충돌 뒤 최신 내용 불러오기 (수정 화면) */
  onReload?: () => void;
}

export const DocumentForm = ({
  projectId,
  target,
  initialValues,
  backPath,
  onReload,
}: DocumentFormProps) => {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const createDocument = useCreateDocument();
  const updateDocument = useUpdateDocument();
  const [conflict, setConflict] = useState(false);
  // 화면을 연 시점의 값과 버전을 고정한다. 뒤에서 다시 받아도 바꾸지 않아야 충돌을 알 수 있다
  const [base] = useState(() => ({ values: initialValues, target }));

  const form = useForm<DocumentFormValues>({
    resolver: zodResolver(documentSchema),
    defaultValues: base.values,
  });
  const { isDirty, isSubmitting } = form.formState;

  const draft = useDocumentDraft({
    form,
    storageKey: draftKey(me?.id ?? '-', projectId, base.target?.id ?? 'new'),
    version: base.target?.version ?? null,
    initialValues: base.values,
  });
  const { blocker, allowLeave } = useLeaveWarning(isDirty);

  // 임시 저장을 되살릴지 고르기 전이나 저장 중에는 입력을 막는다
  const isLocked = !!draft.pending || isSubmitting;

  const formRef = useRef<HTMLFormElement>(null);
  useSubmitShortcut(formRef, isLocked);

  const restoreDraft = () => {
    if (!draft.pending) return;
    form.reset(draft.pending.values, { keepDefaultValues: true });
    draft.accept();
  };

  const onSubmit = async (data: DocumentFormValues) => {
    try {
      const saved = base.target
        ? await updateDocument.mutateAsync({
            id: base.target.id,
            data: { ...data, version: base.target.version },
          })
        : await createDocument.mutateAsync({ ...data, projectId });
      draft.finish();
      allowLeave();
      toast.add({ type: 'success', description: '문서를 저장했습니다' });
      navigate(`/projects/${projectId}/documents/${saved.id}`, {
        replace: true,
      });
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === 'DOCUMENT_VERSION_CONFLICT'
      ) {
        setConflict(true);
        return;
      }
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : '문서를 저장하지 못했습니다',
        priority: 'high',
      });
    }
  };

  const buttons = (
    <div className="flex w-full gap-3">
      <Button
        type="button"
        variant="outline"
        className="flex-1 md:flex-none"
        onClick={() => navigate(backPath)}
      >
        취소
      </Button>
      <Button
        type="submit"
        className="flex-[2] md:flex-none"
        disabled={isLocked}
        aria-keyshortcuts={SUBMIT_KEYS}
      >
        저장
        <SubmitShortcutHint />
      </Button>
    </div>
  );

  return (
    <MarkdownAssistProvider>
      <form
        ref={formRef}
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col max-md:h-full"
      >
        {/* 모바일은 이 영역만 스크롤한다. 하단 바가 스크롤 영역 밖에 있어야 입력 중인 줄이 바에 가려지지 않는다 */}
        <div className="p-4 max-md:min-h-0 max-md:flex-1 max-md:scroll-pb-6 max-md:overflow-auto max-md:overscroll-contain md:p-8">
          <ProjectHeader
            backLabel="돌아가기"
            backTo={backPath}
            title={base.target ? '문서 수정' : '새 문서'}
            actions={<div className="hidden md:flex">{buttons}</div>}
          />
          <main className="mt-6 flex flex-col gap-4">
            {draft.pending && (
              <DraftBanner
                draft={draft.pending}
                outdated={
                  !!base.target && draft.pending.version !== base.target.version
                }
                onRestore={restoreDraft}
                onDiscard={draft.discard}
              />
            )}
            <PixelPanel
              title="문서"
              actions={
                <span role="status" className="text-muted-foreground">
                  {draft.failed
                    ? '임시 저장 실패'
                    : draft.savedAt &&
                      `임시 저장됨 ${formatDisplayDate(draft.savedAt, 'HH:mm')}`}
                </span>
              }
            >
              <fieldset disabled={isLocked} className="min-w-0">
                <DocumentFormFields
                  form={form}
                  projectId={projectId}
                  disabled={isLocked}
                />
              </fieldset>
            </PixelPanel>
          </main>
        </div>
        <FormBottomBar isSubmitting={isLocked} className="md:hidden">
          {buttons}
        </FormBottomBar>
        <LeaveConfirmDialog
          open={blocker.state === 'blocked'}
          draftFailed={draft.failed}
          onStay={() => blocker.reset?.()}
          onLeave={() => blocker.proceed?.()}
        />
        <ConflictDialog
          open={conflict}
          draftFailed={draft.failed}
          onClose={() => setConflict(false)}
          onReload={() => {
            setConflict(false);
            onReload?.();
          }}
        />
      </form>
    </MarkdownAssistProvider>
  );
};
