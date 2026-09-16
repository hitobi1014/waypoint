import type { Ticket } from '@/features/ticket/types.ts';
import * as React from 'react';
import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ticketFormSchema,
  type TicketFormValues,
} from '@/features/ticket/schemas/ticketSchema.ts';
import { format } from 'date-fns';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FieldGroup } from '@/components/ui/field.tsx';
import { Field } from '@/components/ui/field';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { Textarea } from '@/components/ui/textarea';
import { CustomDatePicker } from '@/components/CustomDatePicker.tsx';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';

import { LabelField } from '@/features/ticket/components/fields/LabelField.tsx';
import { PriorityField } from '@/features/ticket/components/fields/PriorityField.tsx';
import { StatusField } from '@/features/ticket/components/fields/StatusField.tsx';
import { MilestoneIdField } from '@/features/ticket/components/fields/MilestoneIdField.tsx';
import { ProjectIdField } from '@/features/ticket/components/fields/ProjectIdField.tsx';

interface TicketPanelProps {
  mode?: 'create' | 'edit';
  initialData?: Ticket;
  trigger?: React.ReactElement;
  projectId?: string; // 특정 프로젝트에서 생성 시 필요
}

export function TicketPanel({
  mode = 'create',
  trigger,
  projectId,
  initialData,
}: TicketPanelProps) {
  const [open, setOpen] = useState(false);
  const form = useForm<TicketFormValues>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: {
      title: initialData?.title || '',
      projectId: projectId || initialData?.projectId || '',
      status: initialData?.status || 'BACKLOG',
      priority: initialData?.priority || 'MEDIUM',
      description: initialData?.description ?? null,
      milestoneId: initialData?.milestoneId ?? null,
      dueDate: initialData?.dueDate ? new Date(initialData.dueDate) : null,
      estimatedHours: initialData?.estimatedHours ?? null,
      labelIds: initialData?.labels?.map((l) => l.id) || [],
    },
  });

  const onSubmit = async (data: TicketFormValues) => {
    try {
      const dto = {
        ...data,
        dueDate: data.dueDate ? format(data.dueDate, 'yyyy-MM-dd') : null,
      };
      if (mode === 'create') {
        // await createTicket(dto);
        console.log('Create:', dto);
      } else {
        // await updateTicket(initialData?.id, dto);
        console.log('Update:', dto);
      }

      // 성공 시 Sheet 닫기
      setOpen(false);
      form.reset();
    } catch (error) {
      console.error(error);
    }
  };

  // TODO useLabel 만들기
  const labels = [
    { label: 'Bug', value: 'bug', color: '#999999' },
    { label: 'Feature', value: 'feature', color: '#FF0000' },
    { label: 'Enhancement', value: 'enhancement', color: '#FFFF00' },
  ];
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {/* Trigger: 외부에서 전달받은 버튼 */}
      {trigger && <SheetTrigger render={trigger} />}
      <SheetContent side="right" className="w-[35%] sm:w-[40%] md:w-[35%]">
        <SheetHeader className="border-b">
          <SheetTitle>
            {mode === 'create' ? '새 티켓 만들기' : '티켓 수정'}
          </SheetTitle>
        </SheetHeader>

        {/* Form Content */}
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex h-full flex-col space-y-4 px-4 py-2"
        >
          <FieldGroup className="flex-1">
            {/*1. 제목*/}
            <Field>
              <CustomFieldLabel htmlFor="ticket-title" required={true}>
                제목
              </CustomFieldLabel>
              <Input
                id="ticket-title"
                placeholder="티켓 제목을 입력하세요"
                {...form.register('title')}
              />
            </Field>
            {/*2. 설명*/}
            <Field>
              <CustomFieldLabel htmlFor="ticket-description">
                설명
              </CustomFieldLabel>
              <Textarea
                id="ticket-description"
                {...form.register('description')}
              />
            </Field>
            {/*3.프로젝트*/}
            <Field>
              <CustomFieldLabel htmlFor="ticket-project">
                프로젝트
              </CustomFieldLabel>
              <Controller
                name="projectId"
                control={form.control}
                render={({ field }) => (
                  <ProjectIdField
                    value={field.value}
                    onValueChange={field.onChange}
                  />
                )}
              />
            </Field>
            {/*4.마일스톤*/}
            <Field>
              <CustomFieldLabel htmlFor="ticket-milestone">
                마일스톤
              </CustomFieldLabel>
              <Controller
                name="milestoneId"
                control={form.control}
                render={({ field }) => (
                  <MilestoneIdField
                    value={field.value}
                    onValueChange={field.onChange}
                  />
                )}
              />
            </Field>

            {/*5. 상태 / 마감일*/}
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <CustomFieldLabel htmlFor="ticket-status" required={true}>
                  상태
                </CustomFieldLabel>
                <Controller
                  name="status"
                  control={form.control}
                  render={({ field }) => (
                    <StatusField
                      value={field.value}
                      onValueChange={field.onChange}
                    />
                  )}
                />
              </Field>

              {/*마감일*/}
              <Field>
                <CustomFieldLabel>마감일</CustomFieldLabel>
                <Controller
                  name="dueDate"
                  control={form.control}
                  render={({ field }) => (
                    <CustomDatePicker
                      value={field.value ?? undefined}
                      onChange={field.onChange}
                    />
                  )}
                />
              </Field>
            </div>

            {/*6. 우선순위*/}
            <Field>
              <CustomFieldLabel>우선순위</CustomFieldLabel>
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <PriorityField
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </Field>

            {/*7. 예상 소요시간*/}
            <Field>
              <CustomFieldLabel>예상 소요시간</CustomFieldLabel>
              <InputGroup>
                <InputGroupInput
                  placeholder="0"
                  type="number"
                  {...form.register('estimatedHours', { valueAsNumber: true })}
                />
                <InputGroupAddon align="inline-end">시간</InputGroupAddon>
              </InputGroup>
            </Field>
            {/*8. 라벨*/}
            <Field>
              <CustomFieldLabel>라벨</CustomFieldLabel>
              <Controller
                name="labelIds"
                control={form.control}
                render={({ field }) => (
                  <LabelField
                    options={labels}
                    value={field.value ?? []}
                    onChange={field.onChange}
                  />
                )}
              />
            </Field>
          </FieldGroup>

          <SheetFooter className="border-t p-4">
            <div className="flex w-full items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                취소
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {mode === 'create' ? '생성' : '수정'}
              </Button>
            </div>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
