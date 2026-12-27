import { Controller, useFormContext } from 'react-hook-form';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
} from '@/components/ui/field';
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

interface TicketMetaFieldsProps {
  isProjectDisabled?: boolean;
}

// 폼 우측: 프로젝트, 마일스톤, 상태, 마감일, 우선순위, 예상 시간, 라벨 (속성 성격의 필드)
export const TicketMetaFields = ({
  isProjectDisabled,
}: TicketMetaFieldsProps) => {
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
    <FieldGroup>
      <Field>
        <CustomFieldLabel htmlFor="ticket-project" required={true}>
          프로젝트
        </CustomFieldLabel>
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
          <FieldDescription className="text-muted-foreground">
            프로젝트는 변경할 수 없습니다
          </FieldDescription>
        )}
        <FieldError errors={[errors.projectId]} />
      </Field>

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
              hideDone
            />
          )}
        />
      </Field>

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

      <Field>
        <CustomFieldLabel required={true}>우선순위</CustomFieldLabel>
        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <PriorityField value={field.value} onChange={field.onChange} />
          )}
        />
      </Field>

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
