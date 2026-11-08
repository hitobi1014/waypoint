import { Controller, useFormContext } from 'react-hook-form';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { CustomDatePicker } from '@/components/CustomDatePicker.tsx';
import { LabelField } from '@/features/ticket/components/fields/LabelField.tsx';
import { PriorityField } from '@/features/ticket/components/fields/PriorityField.tsx';
import { StatusField } from '@/features/ticket/components/fields/StatusField.tsx';
import { MilestoneIdField } from '@/features/ticket/components/fields/MilestoneIdField.tsx';
import { ProjectIdField } from '@/features/ticket/components/fields/ProjectIdField.tsx';
import { useLabels } from '@/features/label/api/useLabels.ts';
import { useDueDateRange } from '@/features/ticket/hooks/useDueDateRange.ts';
import type { TicketFormValues } from '@/features/ticket/schemas/ticketSchema.ts';

interface TicketFormFieldsProps {
  isProjectDisabled?: boolean;
}

export const TicketFormFields = ({
  isProjectDisabled,
}: TicketFormFieldsProps) => {
  const {
    register,
    control,
    watch,
    formState: { errors },
  } = useFormContext<TicketFormValues>();
  const { data: labels = [] } = useLabels();
  const projectId = watch('projectId');
  const milestoneId = watch('milestoneId');
  // 오늘 이후 + 선택한 마일스톤 기간 내로 마감일 제한
  const { minDate, maxDate } = useDueDateRange(projectId, milestoneId);

  return (
    <FieldGroup className="flex-1">
      {/*1. 제목*/}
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
      {/*2. 설명*/}
      <Field>
        <CustomFieldLabel htmlFor="ticket-description">설명</CustomFieldLabel>
        <Textarea id="ticket-description" {...register('description')} />
        <FieldError errors={[errors.description]} />
      </Field>
      {/*3.프로젝트*/}
      <Field>
        <CustomFieldLabel htmlFor="ticket-project">프로젝트</CustomFieldLabel>
        <Controller
          name="projectId"
          control={control}
          render={({ field }) => (
            <ProjectIdField
              value={field.value}
              onValueChange={field.onChange}
              disabled={isProjectDisabled}
            />
          )}
        />
        {isProjectDisabled && (
          <FieldDescription className="text-muted-foreground text-xs">
            프로젝트는 변경할 수 없습니다
          </FieldDescription>
        )}

        <FieldError errors={[errors.projectId]} />
      </Field>
      {/*4.마일스톤*/}
      <Field>
        <CustomFieldLabel htmlFor="ticket-milestone">마일스톤</CustomFieldLabel>
        <Controller
          name="milestoneId"
          control={control}
          render={({ field }) => (
            <MilestoneIdField
              projectId={projectId}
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
            control={control}
            render={({ field }) => (
              <StatusField value={field.value} onValueChange={field.onChange} />
            )}
          />
        </Field>

        {/*마감일*/}
        <Field>
          <CustomFieldLabel>마감일</CustomFieldLabel>
          <Controller
            name="dueDate"
            control={control}
            render={({ field }) => (
              <CustomDatePicker
                // 마일스톤이 바뀌면 달력 초기 월을 새 범위 기준으로 다시 계산
                key={milestoneId ?? 'none'}
                value={field.value ?? undefined}
                onChange={field.onChange}
                minDate={minDate}
                maxDate={maxDate}
              />
            )}
          />
          <FieldError errors={[errors.dueDate]} />
        </Field>
      </div>

      {/*6. 우선순위*/}
      <Field>
        <CustomFieldLabel>우선순위</CustomFieldLabel>
        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <PriorityField value={field.value} onChange={field.onChange} />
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
            {...register('estimatedHours', {
              // 빈 입력은 NaN 대신 null로 변환
              setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
            })}
          />
          <InputGroupAddon align="inline-end">시간</InputGroupAddon>
        </InputGroup>
        <FieldError errors={[errors.estimatedHours]} />
      </Field>
      {/*8. 라벨*/}
      <Field>
        <CustomFieldLabel>라벨</CustomFieldLabel>
        <Controller
          name="labelIds"
          control={control}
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
  );
};
