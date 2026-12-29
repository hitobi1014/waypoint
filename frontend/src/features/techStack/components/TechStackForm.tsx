import { useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { SubmitShortcutHint } from '@/components/SubmitShortcutHint.tsx';
import { Button } from '@/components/ui/button';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast.tsx';
import {
  useCreateTechStack,
  useUpdateTechStack,
} from '@/features/techStack/api/useTechStacks.ts';
import { DeleteTechStackDialog } from '@/features/techStack/components/DeleteTechStackDialog.tsx';
import { TechCategorySelect } from '@/features/techStack/components/TechCategorySelect.tsx';
import { TechNameInput } from '@/features/techStack/components/TechNameInput.tsx';
import type { TechCategory } from '@/features/techStack/constants/techCategory.ts';
import {
  techStackSchema,
  type TechStackFormValues,
} from '@/features/techStack/schemas/techStackSchema.ts';
import type { TechStack } from '@/features/techStack/types.ts';
import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';
import { ApiError } from '@/lib/api.ts';
import { SUBMIT_KEYS } from '@/lib/platform.ts';

interface TechStackFormProps {
  projectId: number;
  /** 있으면 수정 */
  target?: TechStack;
  initialCategory?: TechCategory;
  onClose: () => void;
}

export const TechStackForm = ({
  projectId,
  target,
  initialCategory,
  onClose,
}: TechStackFormProps) => {
  const createTechStack = useCreateTechStack();
  const updateTechStack = useUpdateTechStack();
  // 토스트는 창 뒤에 가려지므로, 이어서 입력할 때의 저장 알림은 창 안에 보여준다
  const [savedName, setSavedName] = useState<string | null>(null);
  const form = useForm<TechStackFormValues>({
    resolver: zodResolver(techStackSchema),
    defaultValues: {
      category: target?.category ?? initialCategory,
      name: target?.name ?? '',
      version: target?.version ?? '',
      description: target?.description ?? '',
    },
  });
  const { errors, isSubmitting } = form.formState;
  const formRef = useRef<HTMLFormElement>(null);
  useSubmitShortcut(formRef, isSubmitting);

  const save = async (values: TechStackFormValues, keepOpen: boolean) => {
    const data = {
      ...values,
      version: values.version || null,
      description: values.description || null,
    };
    try {
      if (target) {
        await updateTechStack.mutateAsync({ id: target.id, data });
      } else {
        await createTechStack.mutateAsync({ ...data, projectId });
      }
      if (!keepOpen) {
        toast.add({ type: 'success', description: `${data.name} 저장됨` });
        return onClose();
      }
      setSavedName(data.name);
      // 같은 분류를 이어서 넣는 일이 많아 분류는 남긴다
      form.reset({
        category: data.category,
        name: '',
        version: '',
        description: '',
      });
      // 저장 중에는 입력이 막혀 있어, 풀린 다음에 포커스를 옮긴다
      setTimeout(() => form.setFocus('name'));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '저장하지 못했습니다';
      if (error instanceof ApiError && error.code === 'TECH_STACK_DUPLICATE') {
        form.setError('name', { message });
        return;
      }
      toast.add({ type: 'error', description: message, priority: 'high' });
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={form.handleSubmit((values) => save(values, false))}
      className="flex flex-col gap-4"
    >
      <Field>
        <CustomFieldLabel htmlFor="tech-category" required>
          분류
        </CustomFieldLabel>
        <Controller
          name="category"
          control={form.control}
          render={({ field }) => (
            <TechCategorySelect
              id="tech-category"
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
        <FieldError errors={[errors.category]} />
      </Field>
      <Field>
        <CustomFieldLabel htmlFor="tech-name" required>
          이름
        </CustomFieldLabel>
        <Controller
          name="name"
          control={form.control}
          render={({ field }) => (
            <TechNameInput
              id="tech-name"
              projectId={projectId}
              inputRef={field.ref}
              value={field.value}
              onChange={field.onChange}
              // 수정 중에는 이미 정한 분류를 바꾸지 않는다
              onPick={(s) => !target && form.setValue('category', s.category)}
              aria-invalid={!!errors.name}
            />
          )}
        />
        <FieldError errors={[errors.name]} />
      </Field>
      <Field>
        <CustomFieldLabel htmlFor="tech-version">버전</CustomFieldLabel>
        <Input
          id="tech-version"
          placeholder="예: 7.4"
          {...form.register('version')}
        />
        <FieldError errors={[errors.version]} />
      </Field>
      <Field>
        <CustomFieldLabel htmlFor="tech-description">메모</CustomFieldLabel>
        <Input
          id="tech-description"
          placeholder="왜 골랐는지, 어디에 쓰는지 (선택)"
          {...form.register('description')}
        />
        <FieldError errors={[errors.description]} />
      </Field>
      {!target && (
        // 읽어 주는 도구가 알아채도록 자리는 항상 둔다
        <p role="status" className="text-primary break-all empty:hidden">
          {savedName && `${savedName} 저장됨`}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        {target && (
          <div className="mr-auto">
            <DeleteTechStackDialog target={target} onDeleted={onClose} />
          </div>
        )}
        {!target && (
          <Button
            type="button"
            variant="outline"
            className="flex-1 md:flex-none"
            disabled={isSubmitting}
            onClick={form.handleSubmit((values) => save(values, true))}
          >
            저장하고 계속
          </Button>
        )}
        <Button
          type="submit"
          className="flex-1 md:flex-none"
          disabled={isSubmitting}
          aria-keyshortcuts={SUBMIT_KEYS}
        >
          저장
          <SubmitShortcutHint />
        </Button>
      </div>
    </form>
  );
};
