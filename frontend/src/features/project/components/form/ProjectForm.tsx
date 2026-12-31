import { zodResolver } from '@hookform/resolvers/zod';
import { addDays, parseISO } from 'date-fns';
import { useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { FormBottomBar } from '@/components/FormBottomBar.tsx';
import { MarkdownAssistProvider } from '@/components/markdown/assist/MarkdownAssistProvider.tsx';
import { CustomDatePicker } from '@/components/CustomDatePicker.tsx';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { MarkdownEditor } from '@/components/markdown/MarkdownEditor.tsx';
import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Field, FieldError, FieldGroup } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/ui/toast.tsx';
import {
  useCreateProject,
  useUpdateProject,
} from '@/features/project/api/useProjects.ts';
import { ProjectFormButtons } from '@/features/project/components/form/ProjectFormButtons.tsx';
import { ProjectHeader } from '@/features/project/components/detail/ProjectHeader.tsx';
import { PROJECT_STATUS_OPTIONS } from '@/features/project/constants/projectStatus.ts';
import {
  createProjectSchema,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  type CreateProjectSchema,
} from '@/features/project/schemas/projectSchema.ts';
import type { ProjectDetail } from '@/features/project/types.ts';
import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';
import type { FormMode } from '@/types/form.ts';

// 모드별 문구
const MODE_TEXT: Record<
  FormMode,
  { title: string; success: string; failure: string }
> = {
  create: {
    title: '새 프로젝트',
    success: '프로젝트 생성 성공',
    failure: '프로젝트 생성에 실패했습니다',
  },
  edit: {
    title: '프로젝트 수정',
    success: '프로젝트 수정 성공',
    failure: '프로젝트 수정에 실패했습니다',
  },
};

interface ProjectFormProps {
  mode: FormMode;
  initialData?: ProjectDetail;
}

/**
 * 페이지가 데이터를 모두 불러온 뒤에 마운트하므로 defaultValues가 항상 최신 initialData 기준이다.
 * 저장하면 상세 페이지로 이동한다.
 */
export function ProjectForm({ mode, initialData }: ProjectFormProps) {
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const navigate = useNavigate();
  const text = MODE_TEXT[mode];
  const backPath =
    mode === 'edit' && initialData
      ? `/projects/${initialData.id}`
      : '/projects';

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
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

  // 종료일은 시작일을 입력한 뒤, 시작일 다음 날부터 고를 수 있다
  const startDate = useWatch({ control, name: 'startDate' });
  const minDueDate = startDate ? addDays(startDate, 1) : undefined;
  // 종료일 입력창은 자체 문자열 상태가 있어서, 값을 비울 때 key 를 바꿔 다시 만든다
  const [dueResetKey, setDueResetKey] = useState(0);

  const handleStartDateChange = (date: Date | undefined) => {
    const dueDate = getValues('dueDate');
    // 시작일을 지웠거나 종료일이 새 시작일 이전이 되면 종료일을 비운다
    if (dueDate && (!date || dueDate <= date)) {
      setValue('dueDate', undefined as unknown as Date);
      setDueResetKey((key) => key + 1);
    }
  };

  const formRef = useRef<HTMLFormElement>(null);
  useSubmitShortcut(formRef, isSubmitting);

  const onSubmit = async (data: CreateProjectSchema) => {
    try {
      let targetId: number;
      if (mode === 'edit' && initialData) {
        await updateProject.mutateAsync({ id: initialData.id, data });
        targetId = initialData.id;
      } else {
        targetId = (await createProject.mutateAsync(data)).id;
      }
      toast.add({ description: text.success });
      navigate(`/projects/${targetId}`, { replace: true });
    } catch (error: unknown) {
      console.error(text.failure, error);
      toast.add({
        type: 'error',
        description: error instanceof Error ? error.message : text.failure,
        priority: 'high',
      });
    }
  };

  const buttons = (stretch: boolean) => (
    <ProjectFormButtons
      mode={mode}
      isSubmitting={isSubmitting}
      onCancel={() => navigate(backPath)}
      stretch={stretch}
    />
  );

  return (
    // 컨테이너 쿼리(@4xl)는 자손에만 적용되므로 패딩은 안쪽 form 에 둔다
    <MarkdownAssistProvider>
      <div className="@container h-full">
        <form
          ref={formRef}
          onSubmit={handleSubmit(onSubmit)}
          className="flex h-full flex-col @4xl:block @4xl:h-auto"
        >
          {/* 이 영역만 스크롤한다. 하단 바가 스크롤 영역 밖에 있어야 입력 중인 줄이 바에 가려지지 않는다 */}
          <div className="min-h-0 flex-1 scroll-pb-6 overflow-auto overscroll-contain p-4 @4xl:overflow-visible @4xl:p-8">
            <ProjectHeader
              backLabel={
                mode === 'edit'
                  ? (initialData?.name ?? '프로젝트')
                  : '프로젝트 목록'
              }
              backTo={backPath}
              title={text.title}
              actions={<div className="hidden @4xl:flex">{buttons(false)}</div>}
            />
            {/* 모바일: 이름 → 설정 → 설명 한 열 / PC: 왼쪽 이름·설명, 오른쪽 설정 */}
            <main className="mt-6 grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_400px] @4xl:items-start">
              <PixelPanel
                title="이름"
                className="@4xl:col-start-1 @4xl:row-start-1"
              >
                <Field>
                  <CustomFieldLabel htmlFor="project-name" required>
                    프로젝트 이름
                  </CustomFieldLabel>
                  <Input
                    id="project-name"
                    placeholder="예: Foundry Core"
                    type="text"
                    {...register('name')}
                  />
                  <FieldError errors={[errors.name]} />
                </Field>
              </PixelPanel>

              <PixelPanel
                title="설정"
                className="@4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1"
              >
                <FieldGroup>
                  <Field>
                    <CustomFieldLabel htmlFor="project-status">
                      상태
                    </CustomFieldLabel>
                    <Controller
                      name="status"
                      control={control}
                      render={({ field }) => (
                        <Select
                          items={PROJECT_STATUS_OPTIONS}
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger id="project-status" className="w-full">
                            <SelectValue placeholder="계획 중" />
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
                    <FieldError errors={[errors.status]} />
                  </Field>
                  <div className="grid grid-cols-2 gap-4 @4xl:grid-cols-1">
                    <Field>
                      <CustomFieldLabel required>시작일</CustomFieldLabel>
                      <Controller
                        name="startDate"
                        control={control}
                        render={({ field }) => (
                          <CustomDatePicker
                            value={field.value}
                            onChange={(date) => {
                              field.onChange(date);
                              handleStartDateChange(date);
                            }}
                          />
                        )}
                      />
                      <FieldError errors={[errors.startDate]} />
                    </Field>
                    <Field>
                      <CustomFieldLabel required>종료일</CustomFieldLabel>
                      <Controller
                        name="dueDate"
                        control={control}
                        render={({ field }) => (
                          <CustomDatePicker
                            key={dueResetKey}
                            value={field.value}
                            onChange={field.onChange}
                            minDate={minDueDate}
                            disabled={!startDate}
                          />
                        )}
                      />
                      <FieldError errors={[errors.dueDate]} />
                    </Field>
                  </div>
                  <p className="text-muted-foreground">
                    시작일과 종료일은 모두 필수예요. 종료일은 시작일보다 뒤여야
                    해요.
                  </p>
                </FieldGroup>
              </PixelPanel>

              <PixelPanel
                title="설명"
                className="@4xl:col-start-1 @4xl:row-start-2"
              >
                <Field>
                  <CustomFieldLabel htmlFor="project-description">
                    설명
                  </CustomFieldLabel>
                  <Controller
                    name="description"
                    control={control}
                    render={({ field, fieldState }) => (
                      <MarkdownEditor
                        id="project-description"
                        aria-label="설명"
                        placeholder="프로젝트에 대한 간단한 설명을 입력하세요"
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
                        aria-invalid={fieldState.invalid}
                      />
                    )}
                  />
                  <FieldError errors={[errors.description]} />
                </Field>
              </PixelPanel>
            </main>
          </div>

          <FormBottomBar isSubmitting={isSubmitting} className="@4xl:hidden">
            {buttons(true)}
          </FormBottomBar>
        </form>
      </div>
    </MarkdownAssistProvider>
  );
}
