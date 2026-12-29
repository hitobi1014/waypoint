import { Controller, type UseFormReturn } from 'react-hook-form';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { MarkdownEditor } from '@/components/markdown/MarkdownEditor.tsx';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import {
  DOCUMENT_CONTENT_MAX_LENGTH,
  type DocumentFormValues,
} from '@/features/document/schemas/documentSchema.ts';
import { useLabels } from '@/features/label/api/useLabels.ts';
import { LabelField } from '@/features/ticket/components/fields/LabelField.tsx';
import { MilestoneIdField } from '@/features/ticket/components/fields/MilestoneIdField.tsx';

interface DocumentFormFieldsProps {
  form: UseFormReturn<DocumentFormValues>;
  projectId: number;
  /** 저장 중이거나 임시 저장을 고르기 전 */
  disabled: boolean;
}

export const DocumentFormFields = ({
  form,
  projectId,
  disabled,
}: DocumentFormFieldsProps) => {
  const { data: labels = [] } = useLabels();
  const { errors } = form.formState;

  return (
    <div className="flex flex-col gap-4">
      <Field>
        <CustomFieldLabel htmlFor="document-title">제목</CustomFieldLabel>
        <Input
          id="document-title"
          aria-invalid={!!errors.title}
          {...form.register('title')}
        />
        <FieldError errors={[errors.title]} />
      </Field>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
        <Field>
          <CustomFieldLabel htmlFor="document-labels">라벨</CustomFieldLabel>
          <Controller
            name="labelIds"
            control={form.control}
            render={({ field }) => (
              <LabelField
                options={labels}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
        <Field>
          <CustomFieldLabel htmlFor="ticket-milestone">
            마일스톤 (선택)
          </CustomFieldLabel>
          <Controller
            name="milestoneId"
            control={form.control}
            render={({ field }) => (
              <MilestoneIdField
                projectId={projectId}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        </Field>
      </div>
      <Field>
        <CustomFieldLabel htmlFor="document-content">본문</CustomFieldLabel>
        <Controller
          name="content"
          control={form.control}
          render={({ field }) => (
            <MarkdownEditor
              id="document-content"
              aria-label="본문"
              value={field.value}
              onChange={field.onChange}
              maxLength={DOCUMENT_CONTENT_MAX_LENGTH}
              disabled={disabled}
              aria-invalid={!!errors.content}
              className="[&_.tiptap]:min-h-96 [&_textarea]:min-h-96"
            />
          )}
        />
        <FieldError errors={[errors.content]} />
      </Field>
    </div>
  );
};
