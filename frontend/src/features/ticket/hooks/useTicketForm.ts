import type { FormMode } from '@/types/form.ts';
import type { CreateTicketRequest, Ticket } from '@/features/ticket/types.ts';
import { useCreateTicket } from '@/features/ticket/api/useTickets.ts';
import { useForm } from 'react-hook-form';
import {
  ticketFormSchema,
  type TicketFormValues,
} from '@/features/ticket/schemas/ticketSchema.ts';
import { zodResolver } from '@hookform/resolvers/zod';
import { toApiDate } from '@/utils/dateUtils.ts';
import { toast } from '@/components/ui/toast.tsx';
import {
  TICKET_FAILURE_MESSAGE,
  TICKET_SUCCESS_MESSAGE,
} from '@/features/ticket/constants/apiMessage.ts';

interface UseTicketFormParams {
  mode: FormMode;
  initialData?: Ticket;
  projectId?: number;
  onSuccess: () => void; // Sheet 닫기는 UI 상태(open)라 컴포넌트가 넘긴다
}

export const useTicketForm = ({
  mode,
  initialData,
  projectId,
  onSuccess,
}: UseTicketFormParams) => {
  const createTicket = useCreateTicket();

  const form = useForm<TicketFormValues>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: {
      title: initialData?.title || '',
      projectId: projectId ?? initialData?.projectId,
      status: initialData?.status || 'BACKLOG',
      priority: initialData?.priority || 'MEDIUM',
      description: initialData?.description ?? null,
      milestoneId: initialData?.milestoneId ?? null,
      dueDate: initialData?.dueDate ? new Date(initialData.dueDate) : null,
      estimatedHours: initialData?.estimatedHours ?? null,
      labelIds: initialData?.labels?.map((l) => l.id) || [],
    },
  });

  const onSubmit = form.handleSubmit(async (data) => {
    const dto: CreateTicketRequest = {
      ...data,
      dueDate: toApiDate(data.dueDate),
    };

    try {
      if (mode === 'create') {
        await createTicket.mutateAsync(dto);
      } else {
        // TODO 미구현 상태 곧 구현 예정
        // await updateTicket(initialData?.id, dto);
        console.log('Update:', dto);
      }
      toast.add({ type: 'success', description: TICKET_SUCCESS_MESSAGE[mode] });
      onSuccess();
      form.reset();
    } catch (error: unknown) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : TICKET_FAILURE_MESSAGE[mode],
        priority: 'high',
      });
    }
  });

  return { form, onSubmit };
};
