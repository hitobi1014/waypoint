import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/markdown/MarkdownEditor.tsx';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CustomDatePicker } from '@/components/CustomDatePicker.tsx';
import { Button } from '@/components/ui/button';
import { parseISO } from 'date-fns';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PROJECT_STATUS_OPTIONS } from '@/features/project/constants/projectStatus.ts';
import {
  createProjectSchema,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  type CreateProjectSchema,
} from '@/features/project/schemas/projectSchema.ts';
import { toast } from '@/components/ui/toast.tsx';
import type { ProjectDetail } from '@/features/project/types.ts';
import type { FormMode } from '@/types/form.ts';
import {
  useCreateProject,
  useUpdateProject,
} from '@/features/project/api/useProjects.ts';

// 모드별 문구
const MODE_TEXT: Record<
  FormMode,
  { submit: string; submitting: string; success: string; failure: string }
> = {
  create: {
    submit: '생성',
    submitting: '생성 중...',
    success: '프로젝트 생성 성공',
    failure: '프로젝트 생성에 실패했습니다',
  },
  edit: {
    submit: '수정',
    submitting: '수정 중...',
    success: '프로젝트 수정 성공',
    failure: '프로젝트 수정에 실패했습니다',
  },
};

interface ProjectFormProps {
  mode: FormMode;
  initialData?: ProjectDetail;
  onSuccess: () => void;
}

/**
 * 모달이 열릴 때마다 마운트되므로 defaultValues가 항상 최신 initialData 기준이다.
 * (닫힐 때 reset하거나 useEffect로 값을 채울 필요가 없다)
 */
export function ProjectForm({
  mode,
  initialData,
  onSuccess,
}: ProjectFormProps) {
  const createProjectMutation = useCreateProject();
  const updateProjectMutation = useUpdateProject();
  const text = MODE_TEXT[mode];

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectSchema>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      status: initialData?.status ?? 'PLANNING',
      startDate: initialData?.startDate
        ? parseISO(initialData.startDate)
        : undefined,
      dueDate: initialData?.dueDate ? parseISO(initialData.dueDate) : undefined,
      // 입력란은 없지만 PATCH 는 전체 교체라, 빠뜨리면 저장소 정보가 지워진다
      repoUrl: initialData?.repoUrl ?? undefined,
      repoOwner: initialData?.repoOwner ?? undefined,
      repoName: initialData?.repoName ?? undefined,
    },
  });

  const onSubmit = async (data: CreateProjectSchema) => {
    try {
      if (mode === 'edit' && initialData) {
        await updateProjectMutation.mutateAsync({ id: initialData.id, data });
      } else {
        await createProjectMutation.mutateAsync(data);
      }
      toast.add({ description: text.success });
      onSuccess();
    } catch (error: unknown) {
      console.error(text.failure, error);
      toast.add({
        type: 'error',
        description: error instanceof Error ? error.message : text.failure,
        priority: 'high',
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex min-h-0 flex-col gap-4"
    >
      {/* 본문만 스크롤, 푸터(버튼)는 고정 */}
      <FieldGroup className="overflow-y-auto p-1">
        <Field>
          <FieldLabel htmlFor="project-name">프로젝트 이름 *</FieldLabel>
          <Input
            id="project-name"
            placeholder="예: Foundry Core"
            type="text"
            {...register('name')}
          />
          {errors.name && (
            <p className="text-destructive text-sm">{errors.name.message}</p>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="project-description">설명</FieldLabel>
          <Controller
            name="description"
            control={control}
            render={({ field, fieldState }) => (
              <MarkdownEditor
                id="project-description"
                placeholder="프로젝트에 대한 간단한 설명을 입력하세요"
                value={field.value ?? ''}
                onChange={field.onChange}
                maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          {errors.description && (
            <p className="text-destructive text-sm">
              {errors.description.message}
            </p>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="project-status">상태</FieldLabel>
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <Select
                items={PROJECT_STATUS_OPTIONS}
                value={field.value}
                onValueChange={field.onChange}
              >
                <SelectTrigger id="project-status">
                  <SelectValue placeholder="기획중" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>프로젝트 상태</SelectLabel>
                    {PROJECT_STATUS_OPTIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
          {errors.status && (
            <p className="text-destructive text-sm">{errors.status.message}</p>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel>시작일</FieldLabel>
            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <CustomDatePicker
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.startDate && (
              <p className="text-destructive text-sm">
                {errors.startDate.message}
              </p>
            )}
          </Field>
          <Field>
            <FieldLabel>종료일</FieldLabel>
            <Controller
              name="dueDate"
              control={control}
              render={({ field }) => (
                <CustomDatePicker
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.dueDate && (
              <p className="text-destructive text-sm">
                {errors.dueDate.message}
              </p>
            )}
          </Field>
        </div>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>취소</DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? text.submitting : text.submit}
        </Button>
      </DialogFooter>
    </form>
  );
}
