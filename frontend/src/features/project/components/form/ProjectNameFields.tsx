import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';
import type { CreateProjectSchema } from '@/features/project/schemas/projectSchema.ts';

interface ProjectNameFieldsProps {
  register: UseFormRegister<CreateProjectSchema>;
  errors: FieldErrors<CreateProjectSchema>;
  /** 수정 화면: 이미 정해져 바꿀 수 없는 키 */
  lockedKey?: string;
}

export const ProjectNameFields = ({
  register,
  errors,
  lockedKey,
}: ProjectNameFieldsProps) => (
  <div className="flex flex-col gap-3">
    <div className="grid grid-cols-[minmax(0,1fr)_7rem] items-start gap-4">
      <Field>
        <CustomFieldLabel htmlFor="project-name" required>
          프로젝트 이름
        </CustomFieldLabel>
        <Input
          id="project-name"
          placeholder="예: Foundry Core"
          type="text"
          aria-invalid={!!errors.name}
          {...register('name')}
        />
        <FieldError errors={[errors.name]} />
      </Field>
      <Field>
        <CustomFieldLabel htmlFor="project-key" required={!lockedKey}>
          키
        </CustomFieldLabel>
        {lockedKey ? (
          <Input id="project-key" value={lockedKey} disabled />
        ) : (
          <Input
            id="project-key"
            placeholder="FDC"
            type="text"
            maxLength={3}
            autoComplete="off"
            aria-describedby="project-key-hint"
            aria-invalid={!!errors.key}
            className="uppercase"
            {...register('key')}
          />
        )}
        <FieldError errors={[errors.key]} />
      </Field>
    </div>
    <p id="project-key-hint" className="text-muted-foreground">
      {lockedKey
        ? `티켓 번호(${lockedKey}-1)에 쓰여서 키는 바꿀 수 없어요.`
        : '영문 3글자 키가 티켓 번호(FDC-1)에 붙어요. 만든 뒤에는 바꿀 수 없어요.'}
    </p>
  </div>
);
