import { useRef } from 'react';
import { FormProvider } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { FormBottomBar } from '@/components/FormBottomBar.tsx';
import { MarkdownAssistProvider } from '@/components/markdown/assist/MarkdownAssistProvider.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';
import { TicketFormButtons } from '@/features/ticket/components/TicketFormButtons.tsx';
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

// 모바일: 패널의 바깥 상자를 없애고 제목 줄만 남겨 입력란을 넓게 쓴다
const FLAT_ON_MOBILE = {
  className:
    'max-md:bg-transparent max-md:shadow-none max-md:[&>header]:bg-transparent max-md:[&>header]:px-0',
  bodyClassName: 'max-md:px-0 max-md:pb-0',
};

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
  const { form, onSubmit, syncDefaultDueDate } = useTicketForm({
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

  const buttonProps = {
    submitLabel: isEdit
      ? '저장'
      : parentTicket
        ? '서브태스크 만들기'
        : '티켓 만들기',
    isSubmitting: form.formState.isSubmitting,
    onCancel: () => navigate(backTo),
  };

  return (
    <FormProvider {...form}>
      <MarkdownAssistProvider>
        <form
          ref={formRef}
          onSubmit={onSubmit}
          className="flex flex-col max-md:h-full"
        >
          {/* 모바일은 이 영역만 스크롤한다. 하단 바가 스크롤 영역 밖에 있어야 입력 중인 줄이 바에 가려지지 않는다 */}
          <div className="flex flex-col gap-6 px-4 py-4 max-md:min-h-0 max-md:flex-1 max-md:scroll-pb-6 max-md:overflow-auto max-md:overscroll-contain md:px-10 md:py-7">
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
                    ? `${initialData.key} 수정`
                    : parentTicket
                      ? '새 서브태스크'
                      : '새 티켓'}
                </span>
              </nav>
              {/* 모바일에서는 하단 고정 바에 버튼을 둔다 */}
              <div className="hidden md:block">
                <TicketFormButtons {...buttonProps} />
              </div>
            </div>

            {/* 모바일은 바로 위 경로와 겹쳐 화면에서만 감춘다 */}
            <h1 className="text-xl max-md:sr-only">
              {isEdit
                ? '티켓 수정'
                : parentTicket
                  ? '새 서브태스크 만들기'
                  : '새 티켓 만들기'}
            </h1>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
              <PixelPanel title="내용" {...FLAT_ON_MOBILE}>
                <TicketMainFields />
              </PixelPanel>
              <PixelPanel title="속성" {...FLAT_ON_MOBILE}>
                <TicketMetaFields
                  isProjectDisabled={isEdit || !!parentTicket}
                  onMilestoneChange={syncDefaultDueDate}
                />
              </PixelPanel>
            </div>
          </div>

          <FormBottomBar
            isSubmitting={form.formState.isSubmitting}
            className="md:hidden"
          >
            <TicketFormButtons {...buttonProps} stretch />
          </FormBottomBar>
        </form>
      </MarkdownAssistProvider>
    </FormProvider>
  );
};
