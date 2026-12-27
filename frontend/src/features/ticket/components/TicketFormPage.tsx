import { useRef } from 'react';
import { FormProvider } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Button } from '@/components/ui/button';
import { SubmitShortcutHint } from '@/components/SubmitShortcutHint.tsx';
import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';
import { isMac } from '@/lib/platform.ts';
import { TicketMainFields } from '@/features/ticket/components/TicketMainFields.tsx';
import { TicketMetaFields } from '@/features/ticket/components/TicketMetaFields.tsx';
import { useTicketForm } from '@/features/ticket/hooks/useTicketForm.ts';
import type { FormMode } from '@/types/form.ts';
import type { Ticket } from '@/features/ticket/types.ts';

interface TicketFormPageProps {
  mode: FormMode;
  initialData?: Ticket; // edit: 상세 조회가 끝난 데이터 (defaultValues는 마운트 시점에만 적용됨)
  projectId?: number; // create: 목록 필터의 프로젝트를 기본값으로
  parentTicket?: Ticket; // create: 서브태스크로 만들 때의 부모 티켓
  backTo: string; // 취소/뒤로가기 경로
  backLabel: string;
}

// 티켓 생성/수정 공용 페이지 레이아웃: 좌측 본문(제목·설명), 우측 속성
export const TicketFormPage = ({
  mode,
  initialData,
  projectId,
  parentTicket,
  backTo,
  backLabel,
}: TicketFormPageProps) => {
  const navigate = useNavigate();
  const isEdit = mode === 'edit';
  const { form, onSubmit } = useTicketForm({
    mode,
    initialData,
    projectId,
    parentTicket,
    // 저장된 티켓의 상세로 이동 (서브태스크 생성은 이어서 추가하기 쉽게 부모 상세로)
    onSuccess: (ticket) =>
      navigate(`/tickets/${parentTicket?.id ?? ticket.id}`),
  });

  const formRef = useRef<HTMLFormElement>(null);
  useSubmitShortcut(formRef, form.formState.isSubmitting);

  return (
    <FormProvider {...form}>
      <form
        ref={formRef}
        onSubmit={onSubmit}
        className="flex flex-col gap-6 px-4 py-5 md:px-10 md:py-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="경로"
            className="text-muted-foreground flex items-center gap-2"
          >
            <Link
              to={backTo}
              className="hover:text-foreground flex items-center gap-1"
            >
              <PixelIcon name="chevron-left" />
              {backLabel}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">
              {isEdit && initialData
                ? `#${initialData.id} 수정`
                : parentTicket
                  ? '새 서브태스크'
                  : '새 티켓'}
            </span>
          </nav>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(backTo)}
            >
              취소
            </Button>
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              aria-keyshortcuts={isMac ? 'Meta+Enter' : 'Control+Enter'}
            >
              {isEdit
                ? '저장'
                : parentTicket
                  ? '서브태스크 만들기'
                  : '티켓 만들기'}
              <SubmitShortcutHint />
            </Button>
          </div>
        </div>

        <h1 className="text-xl">
          {isEdit
            ? '티켓 수정'
            : parentTicket
              ? '새 서브태스크 만들기'
              : '새 티켓 만들기'}
        </h1>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <PixelPanel title="내용">
            <TicketMainFields />
          </PixelPanel>
          <PixelPanel title="속성">
            <TicketMetaFields isProjectDisabled={isEdit || !!parentTicket} />
          </PixelPanel>
        </div>
      </form>
    </FormProvider>
  );
};
