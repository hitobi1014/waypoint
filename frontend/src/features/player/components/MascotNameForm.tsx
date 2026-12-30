import { useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input.tsx';
import { toast } from '@/components/ui/toast.tsx';
import { useUpdatePlayerSettings } from '@/features/player/api/playerQueries.ts';
import {
  type MascotNameFormValues,
  mascotNameSchema,
} from '@/features/player/schemas/mascotName.ts';

import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';

export const MascotNameForm = ({ mascotName }: { mascotName: string }) => {
  const updateSettings = useUpdatePlayerSettings();
  const form = useForm<MascotNameFormValues>({
    resolver: zodResolver(mascotNameSchema),
    // defaultValues 가 아니라 values: 서버 값이 바뀌면 폼도 따라간다 (입력 중인 값은 유지)
    values: { mascotName },
    resetOptions: { keepDirtyValues: true },
  });
  const { errors, isDirty } = form.formState;

  const formRef = useRef<HTMLFormElement>(null);
  useSubmitShortcut(formRef, !isDirty || updateSettings.isPending);

  const submit = form.handleSubmit((values) =>
    updateSettings.mutate(values, {
      onSuccess: (stats) => {
        // 위의 resetOptions 는 직접 부른 reset 에도 적용되므로, 여기서는 꺼야 입력값이 바뀐다
        form.reset(
          { mascotName: stats.mascotName },
          { keepDirtyValues: false },
        );
        toast.add({ type: 'success', title: '이름을 저장했습니다' });
      },
      onError: (error) =>
        toast.add({
          type: 'error',
          priority: 'high',
          title: '이름 저장 실패',
          description: error.message,
        }),
    }),
  );

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      noValidate
      // 저장하지 않은 이름이 있으면 자동 업데이트(새로고침)를 미룬다
      data-unsaved={isDirty || undefined}
    >
      <Field>
        <CustomFieldLabel htmlFor="mascot-name">이름</CustomFieldLabel>
        <div className="flex gap-3">
          <Input
            id="mascot-name"
            aria-invalid={!!errors.mascotName}
            {...form.register('mascotName')}
          />
          <Button type="submit" disabled={!isDirty || updateSettings.isPending}>
            저장
          </Button>
        </div>
        <FieldError errors={[errors.mascotName]} />
      </Field>
    </form>
  );
};
