import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';
import type { FormMode } from '@/types/form.ts';
import type { Milestone } from '@/features/milestone/types.ts';
import { useMemo, useRef } from 'react';
import {
  useCreateMilestone,
  useUpdateMilestone,
} from '@/features/milestone/api/useMilestones.ts';
import {
  createMilestoneSchema,
  type MilestoneFormValues,
} from '@/features/milestone/schemas/milestoneSchema.ts';
import { parseISO } from 'date-fns';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toApiDate } from '@/utils/dateUtils.ts';
import { FormBottomBar } from '@/components/FormBottomBar.tsx';
import { MarkdownAssistProvider } from '@/components/markdown/assist/MarkdownAssistProvider.tsx';
import { toast } from '@/components/ui/toast.tsx';
import { Field, FieldGroup } from '@/components/ui/field.tsx';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import {
  MilestoneDescriptionField,
  MilestoneTitleField,
} from '@/features/milestone/components/fields/MilestoneContentFields.tsx';
import { MilestoneDateFields } from '@/features/milestone/components/fields/MilestoneDateFields.tsx';
import { MilestoneStatusField } from '@/features/milestone/components/fields/MilestoneStatusField.tsx';
import { MilestoneFormButtons } from '@/features/milestone/components/MilestoneFormButtons.tsx';
import { useNavigate } from 'react-router-dom';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';

interface MilestoneFormProps {
  mode: FormMode;
  initialData?: Milestone;
  projectId: number;
  // 마일스톤 기간 검증 및 안내에 사용하는 프로젝트 기간 ('yyyy-MM-dd')
  projectStartDate?: string | null;
  projectDueDate?: string | null;
}

const SUCCESS_MESSAGE: Record<FormMode, string> = {
  create: '마일스톤 생성 성공',
  edit: '마일스톤 수정 성공',
};

export const MilestoneForm = ({
  mode,
  initialData,
  projectId,
  projectStartDate,
  projectDueDate,
}: MilestoneFormProps) => {
  const createMilestone = useCreateMilestone();
  const updateMilestone = useUpdateMilestone();
  const navigate = useNavigate();
  const listPath = `/projects/${projectId}/milestones`;
  // 수정은 상세로, 생성은 목록으로 돌아간다
  const backPath =
    mode === 'edit' && initialData ? `${listPath}/${initialData.id}` : listPath;

  const schema = useMemo(
    () =>
      createMilestoneSchema({
        startDate: projectStartDate,
        dueDate: projectDueDate,
      }),
    [projectStartDate, projectDueDate],
  );

  const getDefaultValues = (): MilestoneFormValues => ({
    title: initialData?.title ?? '',
    projectId,
    description: initialData?.description ?? '',
    status: initialData?.status ?? 'PLANNED',
    startDate: initialData?.startDate ? parseISO(initialData.startDate) : null,
    dueDate: initialData?.dueDate ? parseISO(initialData.dueDate) : null,
  });

  const form = useForm<MilestoneFormValues>({
    resolver: zodResolver(schema),
    defaultValues: getDefaultValues(),
  });
  const {
    formState: { errors, isSubmitting },
  } = form;

  const formRef = useRef<HTMLFormElement>(null);
  useSubmitShortcut(formRef, isSubmitting);

  const onSubmit = async (data: MilestoneFormValues) => {
    const dto = {
      projectId: data.projectId,
      title: data.title,
      description: data.description || null,
      startDate: toApiDate(data.startDate),
      dueDate: toApiDate(data.dueDate),
    };

    try {
      if (mode === 'create') {
        await createMilestone.mutateAsync(dto);
      } else {
        await updateMilestone.mutateAsync({
          id: initialData!.id,
          data: { ...dto, status: data.status },
        });
      }
      toast.add({
        type: 'success',
        description: SUCCESS_MESSAGE[mode],
      });
      navigate(backPath, { replace: true });
    } catch (error: unknown) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error
            ? error.message
            : mode === 'create'
              ? '마일스톤 생성에 실패했습니다'
              : '마일스톤 수정에 실패했습니다',
        priority: 'high',
      });
    }
  };

  return (
    // 컨테이너 쿼리(@4xl)는 자손에만 적용되므로 패딩은 안쪽 div 에 둔다
    <MarkdownAssistProvider>
      <div className="@container h-full">
        <form
          ref={formRef}
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex h-full flex-col @4xl:block @4xl:h-auto"
        >
          {/* 이 영역만 스크롤한다. 하단 바가 스크롤 영역 밖에 있어야 입력 중인 줄이 바에 가려지지 않는다 */}
          <div className="min-h-0 flex-1 scroll-pb-6 overflow-auto overscroll-contain p-4 @4xl:overflow-visible @4xl:p-8">
            <ProjectHeader
              backLabel={mode === 'edit' ? '마일스톤 상세' : '마일스톤 목록'}
              backTo={backPath}
              title={mode === 'create' ? '새 마일스톤' : '마일스톤 수정'}
              actions={
                // 모바일에서는 하단 고정 바에 버튼을 둔다
                <div className="hidden @4xl:flex">
                  <MilestoneFormButtons
                    mode={mode}
                    isSubmitting={isSubmitting}
                    onCancel={() => navigate(backPath)}
                  />
                </div>
              }
            />
            {/* 모바일: 타이틀 → 설정 → 설명 순서로 한 열 / PC: 왼쪽 타이틀·설명, 오른쪽 설정 */}
            <main className="mt-6 grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_350px] @4xl:items-start">
              <PixelPanel
                title="타이틀"
                className="@4xl:col-start-1 @4xl:row-start-1"
              >
                <MilestoneTitleField form={form} />
              </PixelPanel>

              <PixelPanel
                title="설정"
                className="@4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1"
              >
                <FieldGroup>
                  {mode === 'edit' && (
                    <Field>
                      <CustomFieldLabel htmlFor="milestone-status">
                        상태
                      </CustomFieldLabel>
                      <Controller
                        name="status"
                        control={form.control}
                        render={({ field }) => (
                          <MilestoneStatusField
                            value={field.value}
                            onValueChange={field.onChange}
                          />
                        )}
                      />
                    </Field>
                  )}
                  <MilestoneDateFields
                    control={form.control}
                    startDateError={errors.startDate}
                    dueDateError={errors.dueDate}
                    projectStartDate={projectStartDate}
                    projectDueDate={projectDueDate}
                  />
                </FieldGroup>
              </PixelPanel>

              <PixelPanel
                title="설명"
                className="@4xl:col-start-1 @4xl:row-start-2"
              >
                <MilestoneDescriptionField form={form} />
              </PixelPanel>
            </main>
          </div>

          <FormBottomBar isSubmitting={isSubmitting} className="@4xl:hidden">
            <MilestoneFormButtons
              mode={mode}
              isSubmitting={isSubmitting}
              onCancel={() => navigate(backPath)}
              stretch
            />
          </FormBottomBar>
        </form>
      </div>
    </MarkdownAssistProvider>
  );
};
