import * as React from 'react';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { parseISO } from 'date-fns';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/markdown/MarkdownEditor.tsx';
import { Field, FieldError, FieldGroup } from '@/components/ui/field';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast.tsx';
import { toApiDate } from '@/utils/dateUtils.ts';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import {
  useCreateMilestone,
  useUpdateMilestone,
} from '@/features/milestone/api/useMilestones.ts';
import { MilestoneFormButtons } from '@/features/milestone/components/MilestoneFormButtons.tsx';
import { MilestoneDateFields } from '@/features/milestone/components/fields/MilestoneDateFields.tsx';
import { MilestoneStatusField } from '@/features/milestone/components/fields/MilestoneStatusField.tsx';
import {
  MILESTONE_DESCRIPTION_MAX_LENGTH,
  MILESTONE_TITLE_MAX_LENGTH,
  type MilestoneFormValues,
  createMilestoneSchema,
} from '@/features/milestone/schemas/milestoneSchema.ts';
import type { Milestone } from '@/features/milestone/types.ts';
import type { FormMode } from '@/types/form.ts';

interface MilestonePanelProps {
  mode?: FormMode;
  initialData?: Milestone;
  trigger?: React.ReactElement;
  projectId: number;
  // 마일스톤 기간 검증 및 안내에 사용하는 프로젝트 기간 ('yyyy-MM-dd')
  projectStartDate?: string | null;
  projectDueDate?: string | null;
  // 외부에서 열림 상태를 제어할 때 사용 (예: 카드 메뉴에서 수정 열기)
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const SUCCESS_MESSAGE: Record<FormMode, string> = {
  create: '😎 마일스톤 생성 성공',
  edit: '✅ 마일스톤 수정 성공',
};

export const MilestonePanel = ({
  mode = 'create',
  initialData,
  trigger,
  projectId,
  projectStartDate,
  projectDueDate,
  open: controlledOpen,
  onOpenChange,
}: MilestonePanelProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const createMilestone = useCreateMilestone();
  const updateMilestone = useUpdateMilestone();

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
  const title = useWatch({ control: form.control, name: 'title' });

  // 열고 닫을 때마다 폼을 최신 initialData 기준으로 초기화 (이전 입력값/에러 제거)
  const handleOpenChange = (nextOpen: boolean) => {
    setInternalOpen(nextOpen);
    onOpenChange?.(nextOpen);
    form.reset(getDefaultValues());
  };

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
      // TODO API 연동 후 성공 토스트 추가 (현재는 mutation이 껍데기라 저장되지 않음)
      handleOpenChange(false);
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
    <Sheet open={open} onOpenChange={handleOpenChange}>
      {trigger && <SheetTrigger render={trigger} />}
      <SheetContent side="right" className="w-[35%] sm:w-[40%] md:w-[35%]">
        <SheetHeader className="border-b">
          <SheetTitle>
            {mode === 'create' ? '새 마일스톤' : '마일스톤 수정'}
          </SheetTitle>
        </SheetHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex h-full flex-col space-y-4 px-4 py-2"
        >
          <FieldGroup className="flex-1">
            {/*1. 타이틀*/}
            <Field>
              <div className="flex items-center justify-between">
                <CustomFieldLabel htmlFor="milestone-title" required>
                  타이틀
                </CustomFieldLabel>
                <span className="text-muted-foreground">
                  {title?.length ?? 0}/{MILESTONE_TITLE_MAX_LENGTH}
                </span>
              </div>
              <Input
                id="milestone-title"
                placeholder="예: 베타 테스트"
                maxLength={MILESTONE_TITLE_MAX_LENGTH}
                {...form.register('title')}
              />
              <FieldError errors={[errors.title]} />
            </Field>

            {/*2. 설명*/}
            <Field>
              <CustomFieldLabel htmlFor="milestone-description">
                설명
              </CustomFieldLabel>
              <Controller
                name="description"
                control={form.control}
                render={({ field, fieldState }) => (
                  <MarkdownEditor
                    id="milestone-description"
                    placeholder="목표, 범위, 완료 기준을 적어두세요"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    maxLength={MILESTONE_DESCRIPTION_MAX_LENGTH}
                    aria-invalid={fieldState.invalid}
                  />
                )}
              />
              <FieldError errors={[errors.description]} />
            </Field>

            {/*3. 시작일 / 종료일*/}
            <MilestoneDateFields
              control={form.control}
              startDateError={errors.startDate}
              dueDateError={errors.dueDate}
              projectStartDate={projectStartDate}
              projectDueDate={projectDueDate}
            />

            {/*4. 상태 (수정 시에만)*/}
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
          </FieldGroup>

          <MilestoneFormButtons
            mode={mode}
            isSubmitting={isSubmitting}
            onCancel={() => handleOpenChange(false)}
          />
        </form>
      </SheetContent>
    </Sheet>
  );
};
