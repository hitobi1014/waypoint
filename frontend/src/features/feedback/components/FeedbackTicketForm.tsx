import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { Button } from '@/components/ui/button';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast.tsx';
import { useCreateFeedbackTicket } from '@/features/feedback/api/useFeedback.ts';
import {
  FEEDBACK_TICKET_TITLE_MAX_LENGTH,
  feedbackTicketSchema,
  type FeedbackTicketFormValues,
} from '@/features/feedback/schemas/feedbackTicketSchema.ts';
import type { Feedback } from '@/features/feedback/types.ts';
import { showError } from '@/features/feedback/utils/showError.ts';

interface FeedbackTicketFormProps {
  feedback: Feedback;
  onCreated: (feedback: Feedback) => void;
  onCancel: () => void;
}

/** 내용의 첫 줄을 제목으로 채워 두고 고칠 수 있게 한다 */
export const FeedbackTicketForm = ({
  feedback,
  onCreated,
  onCancel,
}: FeedbackTicketFormProps) => {
  const createTicket = useCreateFeedbackTicket();
  const form = useForm<FeedbackTicketFormValues>({
    resolver: zodResolver(feedbackTicketSchema),
    defaultValues: {
      title: feedback.content
        .split('\n', 1)[0]
        .slice(0, FEEDBACK_TICKET_TITLE_MAX_LENGTH),
    },
  });
  const { errors, isSubmitting } = form.formState;

  const handleSubmit = async ({ title }: FeedbackTicketFormValues) => {
    try {
      const updated = await createTicket.mutateAsync({
        id: feedback.id,
        title,
      });
      toast.add({
        type: 'success',
        description: `티켓 #${updated.ticketId} 을 만들었습니다`,
      });
      onCreated(updated);
    } catch (error) {
      showError(error, '티켓을 만들지 못했습니다');
    }
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="flex flex-col gap-3"
    >
      <Field>
        <CustomFieldLabel htmlFor="feedback-ticket-title" required>
          티켓 제목
        </CustomFieldLabel>
        <Input
          id="feedback-ticket-title"
          autoFocus
          aria-invalid={!!errors.title}
          {...form.register('title')}
        />
        <FieldError errors={[errors.title]} />
      </Field>
      <p className="text-muted-foreground">
        내용과 기기 정보는 설명에 옮기고, 답장 이메일은 옮기지 않습니다. 상태는
        Backlog 입니다.
      </p>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>
          취소
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          만들기
        </Button>
      </div>
    </form>
  );
};
