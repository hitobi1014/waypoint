import type { ComponentProps } from 'react';
import { get, useFormContext } from 'react-hook-form';
import { CustomFieldLabel } from '@/components/CustomFieldLabel.tsx';
import { Field, FieldError } from '@/components/ui/field.tsx';
import { Input } from '@/components/ui/input';

interface TextFieldProps extends ComponentProps<typeof Input> {
  id: string;
  name: string;
  label: string;
  required?: boolean;
}

/** 라벨 + 입력란 + 오류 문구 (FormProvider 안에서) */
export const TextField = ({
  id,
  name,
  label,
  required,
  ...props
}: TextFieldProps) => {
  const { register, formState } = useFormContext();
  const error = get(formState.errors, name);

  return (
    <Field>
      <CustomFieldLabel htmlFor={id} required={required}>
        {label}
      </CustomFieldLabel>
      <Input id={id} aria-invalid={!!error} {...register(name)} {...props} />
      <FieldError errors={[error]} />
    </Field>
  );
};
