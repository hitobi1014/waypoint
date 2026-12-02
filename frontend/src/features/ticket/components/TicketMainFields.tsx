import { useFormContext } from 'react-hook-form';
import { Field, FieldError, FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import type { TicketFormValues } from '@/features/ticket/schemas/ticketSchema.ts';

// 폼 좌측: 제목, 설명 (본문 성격의 필드)
export const TicketMainFields = () => {
  const {
    register,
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
        <Textarea
          id="ticket-description"
          className="font-prose min-h-48"
          {...register('description')}
        />
        <FieldError errors={[errors.description]} />
      </Field>
    </FieldGroup>
  );
};
