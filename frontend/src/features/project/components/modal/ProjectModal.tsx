import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
import { Plus } from 'lucide-react';
import { useState, useEffect } from 'react';
import { parseISO } from 'date-fns';

import { PROJECT_STATUS_OPTIONS } from '@/features/project/constants/projectStatus.ts';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  createProjectSchema,
  type CreateProjectSchema,
} from '@/features/project/schemas/projectSchema.ts';
import { toast } from '@/components/ui/toast.tsx';
import type { ProjectDetail } from '@/features/project/types.ts';
import type { FormMode } from '@/types/form.ts';
import {
  useCreateProject,
  useUpdateProject,
} from '@/features/project/api/useProjects.ts';

interface ProjectModalProps {
  mode?: FormMode;
  initialData?: ProjectDetail;
  trigger?: React.ReactElement;
}

export function ProjectModal({
  mode = 'create',
  initialData,
  trigger,
}: ProjectModalProps) {
  const [open, setOpen] = useState(false);
  const createProjectMutation = useCreateProject();
  const updateProjectMutation = useUpdateProject();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateProjectSchema>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: '',
      description: '',
      status: 'PLANNING',
    },
  });

  // mode가 edit이고 initialData가 있을 때 폼 값 설정
  useEffect(() => {
    if (mode === 'edit' && initialData) {
      reset({
        name: initialData.name,
        description: initialData.description || '',
        status: initialData.status,
        startDate: initialData.startDate
          ? parseISO(initialData.startDate)
          : undefined,
        dueDate: initialData.dueDate
          ? parseISO(initialData.dueDate)
          : undefined,
      });
    }
  }, [mode, initialData, reset]);

  const onSubmit = async (data: CreateProjectSchema) => {
    try {
      if (mode === 'create') {
        await createProjectMutation.mutateAsync(data);
        toast.add({
          description: '프로젝트 생성 성공',
        });
      } else {
        await updateProjectMutation.mutateAsync({
          id: initialData!.id,
          data,
        });
        toast.add({
          description: '프로젝트 수정 성공',
        });
      }

      // 성공 시 모달 닫기
      setOpen(false);
    } catch (error: unknown) {
      console.error(
        mode === 'create' ? '프로젝트 생성 실패:' : '프로젝트 수정 실패:',
        error,
      );

      const errorMessage =
        error instanceof Error
          ? error.message
          : mode === 'create'
            ? '프로젝트 생성에 실패했습니다'
            : '프로젝트 수정에 실패했습니다';

      toast.add({
        type: 'error',
        description: errorMessage,
        priority: 'high',
      });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        setOpen(isOpen);
        if (!isOpen) {
          // 모달 닫힐때 reset
          setTimeout(() => {
            reset(
              mode === 'create'
                ? {
                    name: '',
                    description: '',
                    status: 'PLANNING',
                  }
                : undefined,
            );
          }, 300);
        }
      }}
    >
      {trigger ? (
        <DialogTrigger render={trigger} />
      ) : (
        <DialogTrigger
          render={
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              <p className="font-bold">새 프로젝트</p>
            </Button>
          }
        />
      )}
      <DialogContent className="sm:max-w-125" showCloseButton={true}>
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? '새 프로젝트 만들기' : '프로젝트 수정'}
          </DialogTitle>
        </DialogHeader>
        {/* 다이얼로그 폼*/}
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="project-name">프로젝트 이름 *</FieldLabel>
              <Input
                id="project-name"
                placeholder="예: Foundry Core"
                type="text"
                {...register('name')}
              />
              {/* ✅ 에러 메시지 표시 */}
              {errors.name && (
                <p className="text-destructive text-sm">
                  {errors.name.message}
                </p>
              )}
            </Field>
            <Field>
              <FieldLabel htmlFor="project-description">설명</FieldLabel>
              <Textarea
                id="project-description"
                placeholder="프로젝트에 대한 간단한 설명을 입력하세요"
                rows={4}
                {...register('description')}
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
                <p className="text-destructive text-sm">
                  {errors.status.message}
                </p>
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
            <DialogClose render={<Button variant="outline" />}>
              취소
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? mode === 'create'
                  ? '생성 중...'
                  : '수정 중...'
                : mode === 'create'
                  ? '생성'
                  : '수정'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
