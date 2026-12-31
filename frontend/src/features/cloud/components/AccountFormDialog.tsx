import { useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from '@/components/ui/toast.tsx';
import {
  useDeleteCloudAccount,
  useSaveCloudAccount,
} from '@/features/cloud/api/useCloud.ts';
import { BillingFields } from '@/features/cloud/components/BillingFields.tsx';
import { CloudDialog } from '@/features/cloud/components/CloudDialog.tsx';
import { CloudFormFooter } from '@/features/cloud/components/CloudFormFooter.tsx';
import { TextField } from '@/features/cloud/components/TextField.tsx';
import { PLATFORM_SUGGESTIONS } from '@/features/cloud/constants/cloud.ts';
import {
  cloudAccountSchema,
  toAccountForm,
  toAccountRequest,
  type CloudAccountFormValues,
} from '@/features/cloud/schemas/cloudSchema.ts';
import type { CloudAccount } from '@/features/cloud/types.ts';
import { showError } from '@/features/cloud/utils/showError.ts';
import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';
import { ApiError } from '@/lib/api.ts';

interface AccountFormDialogProps {
  /** 있으면 수정 */
  target?: CloudAccount;
  onSaved?: (account: CloudAccount) => void;
  onClose: () => void;
}

export const AccountFormDialog = ({
  target,
  onSaved,
  onClose,
}: AccountFormDialogProps) => {
  const saveAccount = useSaveCloudAccount();
  const deleteAccount = useDeleteCloudAccount();
  const form = useForm<CloudAccountFormValues>({
    resolver: zodResolver(cloudAccountSchema),
    defaultValues: toAccountForm(target),
  });
  const { isSubmitting } = form.formState;
  const formRef = useRef<HTMLFormElement>(null);
  useSubmitShortcut(formRef, isSubmitting);

  const save = async (values: CloudAccountFormValues) => {
    try {
      const saved = await saveAccount.mutateAsync({
        id: target?.id,
        data: toAccountRequest(values),
      });
      toast.add({ type: 'success', description: '계정 저장됨' });
      onSaved?.(saved);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CLOUD_ACCOUNT_DUPLICATE')
        return form.setError('login', { message: error.message });
      showError(error, '저장하지 못했습니다');
    }
  };

  const remove = async () => {
    try {
      await deleteAccount.mutateAsync(target!.id);
      toast.add({ description: '계정 삭제됨' });
      onClose();
    } catch (error) {
      showError(error, '삭제하지 못했습니다');
    }
  };

  return (
    <CloudDialog title={target ? '계정 수정' : '새 계정'} onClose={onClose}>
      <FormProvider {...form}>
        <form
          ref={formRef}
          onSubmit={(event) => {
            // 항목 폼 위에서 열려도 바깥 폼이 함께 제출되지 않게 막는다
            event.stopPropagation();
            void form.handleSubmit(save)(event);
          }}
          className="flex flex-col gap-4"
        >
          <TextField
            id="cloud-account-platform"
            name="platform"
            label="플랫폼"
            required
            placeholder="예: Vercel"
            list="cloud-platforms"
            autoComplete="off"
          />
          <datalist id="cloud-platforms">
            {PLATFORM_SUGGESTIONS.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <TextField
            id="cloud-account-login"
            name="login"
            label="로그인 계정"
            required
            placeholder="이메일 또는 아이디"
            autoComplete="off"
          />
          <div className="grid grid-cols-2 gap-4">
            <TextField
              id="cloud-account-plan"
              name="plan"
              label="플랜"
              placeholder="예: Hobby"
            />
            <TextField
              id="cloud-account-slots"
              name="slotLimit"
              label="만들 수 있는 개수"
              inputMode="numeric"
              placeholder="제한 없음"
            />
          </div>
          <BillingFields idPrefix="cloud-account" priceLabel="요금" />
          <TextField
            id="cloud-account-console"
            name="consoleUrl"
            label="콘솔 URL"
            inputMode="url"
            placeholder="https://"
          />
          <TextField
            id="cloud-account-memo"
            name="memo"
            label="메모"
            placeholder="비밀번호와 키는 적지 마세요"
          />
          <CloudFormFooter
            isSubmitting={isSubmitting}
            deletion={
              target && {
                name: `${target.platform} ${target.login}`,
                onDelete: remove,
                isPending: deleteAccount.isPending,
              }
            }
          />
        </form>
      </FormProvider>
    </CloudDialog>
  );
};
