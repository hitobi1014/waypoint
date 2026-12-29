import { Controller, useFormContext } from 'react-hook-form';
import { Field, FieldError, FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/markdown/MarkdownEditor.tsx';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import {
  TICKET_DESCRIPTION_MAX_LENGTH,
  type TicketFormValues,
} from '@/features/ticket/schemas/ticketSchema.ts';

// 폼 좌측: 제목, 설명 (본문 성격의 필드)
export const TicketMainFields = () => {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<TicketFormValues>();

  return (
    <FieldGroup>
      <Field>
        <CustomFieldLabel htmlFor="ticket-title" required={true}>
          제목
        </CustomFieldLabel>
        <Input
          id="ticket-title"
          placeholder="티켓 제목을 입력하세요"
          {...register('title')}
        />
        <FieldError errors={[errors.title]} />
      </Field>
      <Field>
        <CustomFieldLabel htmlFor="ticket-description">설명</CustomFieldLabel>
        {/* 값은 폼이 소유한다. 제어 컴포넌트라 register 대신 Controller 로 연결 */}
        <Controller
          name="description"
          control={control}
          render={({ field, fieldState }) => (
            <MarkdownEditor
              id="ticket-description"
              aria-label="설명"
              value={field.value ?? ''}
              onChange={field.onChange}
              maxLength={TICKET_DESCRIPTION_MAX_LENGTH}
              aria-invalid={fieldState.invalid}
            />
          )}
        />
        <FieldError errors={[errors.description]} />
      </Field>
    </FieldGroup>
  );
};
