import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { MarkdownEditor } from '@/components/markdown/MarkdownEditor.tsx';
import { Field, FieldError, FieldGroup } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input.tsx';
import {
  MILESTONE_DESCRIPTION_MAX_LENGTH,
  MILESTONE_TITLE_MAX_LENGTH,
  type MilestoneFormValues,
} from '@/features/milestone/schemas/milestoneSchema.ts';

interface MilestoneFieldProps {
  form: UseFormReturn<MilestoneFormValues>;
}

// 타이틀 입력
export const MilestoneTitleField = ({ form }: MilestoneFieldProps) => {
  const { errors } = form.formState;
  const title = useWatch({ control: form.control, name: 'title' });

  return (
    <FieldGroup>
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
    </FieldGroup>
  );
};

// 설명 입력
export const MilestoneDescriptionField = ({ form }: MilestoneFieldProps) => {
  const { errors } = form.formState;

  return (
    <FieldGroup>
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
              aria-label="설명"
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
    </FieldGroup>
  );
};
