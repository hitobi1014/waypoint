import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import type { useTestLogin } from '@/features/auth/api/useAuth.ts';
import {
  loginSchema,
  type LoginFormValues,
} from '@/features/auth/schemas/loginSchema.ts';

const FIELDS = [
  { name: 'username', label: '아이디', type: 'text', complete: 'username' },
  {
    name: 'password',
    label: '비밀번호',
    type: 'password',
    complete: 'current-password',
  },
] as const;

interface TestLoginFormProps {
  /** 에러 알림과 버튼 잠금을 페이지가 함께 쓰므로 mutation 은 위에서 받는다 */
  login: ReturnType<typeof useTestLogin>;
}

export const TestLoginForm = ({ login }: TestLoginFormProps) => {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onError: (error) => {
        error.fieldErrors?.forEach(({ field, message }) => {
          if (field === 'username' || field === 'password') {
            setError(field, { message });
          }
        });
      },
    }),
  );

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {FIELDS.map(({ name, label, type, complete }) => (
        <Field key={name} data-invalid={!!errors[name]}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Input
            id={name}
            type={type}
            autoComplete={complete}
            readOnly={login.isPending}
            aria-invalid={!!errors[name]}
            {...register(name)}
          />
          <FieldError errors={[errors[name]]} />
        </Field>
      ))}
      <Button
        type="submit"
        variant="outline"
        className="w-full"
        disabled={login.isPending}
      >
        <PixelIcon
          name={login.isPending ? 'play' : 'login'}
          className={login.isPending ? 'animate-px-blink' : undefined}
        />
        {login.isPending ? '접속 중...' : '테스트 계정으로 로그인'}
      </Button>
    </form>
  );
};
