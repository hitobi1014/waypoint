import { useMemo } from 'react';
import { parseISO } from 'date-fns';
import type { FormMode } from '@/types/form.ts';
import type {
  CreateTicketRequest,
  Ticket,
  UpdateTicketRequest,
} from '@/features/ticket/types.ts';
import type { Milestone } from '@/features/milestone/types.ts';
import {
  useCreateTicket,
  useUpdateTicket,
} from '@/features/ticket/api/useTickets.ts';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import {
  createTicketFormSchema,
  type TicketFormValues,
} from '@/features/ticket/schemas/ticketSchema.ts';
import {
  getDefaultDueDate,
  getMilestonePeriod,
} from '@/features/ticket/utils/dueDateRange.ts';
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
  parentTicket?: Ticket; // 서브태스크 생성: 프로젝트·마일스톤을 부모에서 가져온다
  onSuccess: (ticket: Ticket) => void; // 저장 후 이동은 라우팅이라 컴포넌트가 넘긴다
}

export const useTicketForm = ({
  mode,
  initialData,
  projectId,
  parentTicket,
  onSuccess,
}: UseTicketFormParams) => {
  const queryClient = useQueryClient();
  const createTicket = useCreateTicket();
  const updateTicket = useUpdateTicket();

  // 마일스톤 기간 검증용: 마일스톤 필드가 이미 받아둔 캐시를 재사용
  const resolver = useMemo(
    () =>
      zodResolver(
        createTicketFormSchema((pid, milestoneId) => {
          const milestone = queryClient
            .getQueryData<Milestone[]>(['milestones', pid])
            ?.find((m) => m.id === milestoneId);
          return milestone ? getMilestonePeriod(milestone) : undefined;
        }, initialData?.dueDate ?? null),
      ),
    [queryClient, initialData?.dueDate],
  );

  const getCreateDueDate = (pid?: number, milestoneId?: number | null) =>
    getDefaultDueDate(
      queryClient
        .getQueryData<Milestone[]>(['milestones', pid])
        ?.find((m) => m.id === milestoneId),
      parentTicket?.dueDate,
    );

  const form = useForm<TicketFormValues>({
    resolver,
    defaultValues: {
      title: initialData?.title || '',
      // 수정 시에는 티켓 자신의 프로젝트가 우선 (목록 필터 projectId로 덮어쓰지 않는다)
      projectId: initialData?.projectId ?? parentTicket?.projectId ?? projectId,
      status: initialData?.status || (parentTicket ? 'TODO' : 'BACKLOG'),
      priority: initialData?.priority || 'MEDIUM',
      description: initialData?.description ?? null,
      milestoneId:
        initialData?.milestoneId ?? parentTicket?.milestoneId ?? null,
      // 수정 시에는 비어 있는 마감일도 그대로 둔다
      dueDate: initialData
        ? initialData.dueDate
          ? parseISO(initialData.dueDate)
          : null
        : getCreateDueDate(parentTicket?.projectId, parentTicket?.milestoneId),
      estimatedHours: initialData?.estimatedHours ?? null,
      labelIds: initialData?.labels?.map((l) => l.id) || [],
    },
  });

  // 렌더 중에 읽어야 React Hook Form 이 변경 여부를 추적한다
  const isDueDateEdited = !!form.formState.dirtyFields.dueDate;

  /** 자동으로 채운 마감일을 사용자가 고치지 않았다면 새 마일스톤 기간에 맞춰 다시 채운다 */
  const syncDefaultDueDate = (milestoneId: number | null) => {
    if (mode !== 'create' || isDueDateEdited) return;
    form.resetField('dueDate', {
      defaultValue: getCreateDueDate(form.getValues('projectId'), milestoneId),
    });
  };

  const onSubmit = form.handleSubmit(async (data) => {
    // projectId는 생성에만 필요하므로 분리하고, 나머지는 생성/수정이 공유한다
    const { projectId, ...fields } = data;
    const updateDto: UpdateTicketRequest = {
      ...fields,
      description: fields.description || null,
      dueDate: toApiDate(fields.dueDate),
    };

    try {
      let saved: Ticket;
      if (mode === 'edit' && initialData) {
        saved = await updateTicket.mutateAsync({
          ticketId: initialData.id,
          // externalRef 는 입력란이 없다. 빠뜨리면 지워지므로 기존 값을 그대로 보낸다
          data: { ...updateDto, externalRef: initialData.externalRef },
        });
      } else {
        const createDto: CreateTicketRequest = {
          ...updateDto,
          projectId,
          parentTicketId: parentTicket?.id,
        };
        saved = await createTicket.mutateAsync(createDto);
      }
      toast.add({ type: 'success', description: TICKET_SUCCESS_MESSAGE[mode] });
      onSuccess(saved);
    } catch (error: unknown) {
      toast.add({
        type: 'error',
        description:
          error instanceof Error ? error.message : TICKET_FAILURE_MESSAGE[mode],
        priority: 'high',
      });
    }
  });

  return { form, onSubmit, syncDefaultDueDate };
};
