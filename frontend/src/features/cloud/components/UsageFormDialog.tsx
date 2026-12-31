import { useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { toast } from '@/components/ui/toast.tsx';
import {
  useDeleteCloudUsage,
  useSaveCloudUsage,
} from '@/features/cloud/api/useCloud.ts';
import { AccountFormDialog } from '@/features/cloud/components/AccountFormDialog.tsx';
import { BillingFields } from '@/features/cloud/components/BillingFields.tsx';
import { CloudDialog } from '@/features/cloud/components/CloudDialog.tsx';
import { CloudFormFooter } from '@/features/cloud/components/CloudFormFooter.tsx';
import { TextField } from '@/features/cloud/components/TextField.tsx';
import { UsageTargetFields } from '@/features/cloud/components/UsageTargetFields.tsx';
import { CLOUD_ROLE_LABEL } from '@/features/cloud/constants/cloud.ts';
import {
  cloudUsageSchema,
  toUsageForm,
  toUsageRequest,
  type CloudUsageFormValues,
} from '@/features/cloud/schemas/cloudSchema.ts';
import type { CloudAccount, CloudUsage } from '@/features/cloud/types.ts';
import { showError } from '@/features/cloud/utils/showError.ts';
import type { ProjectListItem } from '@/features/project/types.ts';
import { useSubmitShortcut } from '@/hooks/useSubmitShortcut.ts';

interface UsageFormDialogProps {
  /** id 가 있으면 수정, 없으면 새 항목의 기본값 */
  initial: Partial<CloudUsage>;
  accounts: CloudAccount[];
  projects: ProjectListItem[];
  onClose: () => void;
}

const URL_FIELDS = [
  { name: 'serviceUrl', label: '서비스 URL' },
  { name: 'consoleUrl', label: '콘솔 URL' },
  { name: 'logUrl', label: '로그 URL' },
];

export const UsageFormDialog = ({
  initial,
  accounts,
  projects,
  onClose,
}: UsageFormDialogProps) => {
  const saveUsage = useSaveCloudUsage();
  const deleteUsage = useDeleteCloudUsage();
  const [isAddingAccount, setIsAddingAccount] = useState(false);
  const form = useForm<CloudUsageFormValues>({
    resolver: zodResolver(cloudUsageSchema),
    defaultValues: toUsageForm(initial),
  });
  const { isSubmitting } = form.formState;
  const isEtc = useWatch({ control: form.control, name: 'role' }) === 'ETC';
  const formRef = useRef<HTMLFormElement>(null);
  useSubmitShortcut(formRef, isSubmitting || isAddingAccount);

  const save = async (values: CloudUsageFormValues) => {
    try {
      await saveUsage.mutateAsync({
        id: initial.id,
        data: toUsageRequest(values),
      });
      toast.add({ type: 'success', description: '클라우드 항목 저장됨' });
      onClose();
    } catch (error) {
      showError(error, '저장하지 못했습니다');
    }
  };

  const remove = async () => {
    try {
      await deleteUsage.mutateAsync(initial.id!);
      toast.add({ description: '클라우드 항목 삭제됨' });
      onClose();
    } catch (error) {
      showError(error, '삭제하지 못했습니다');
    }
  };

  const projectName = projects.find((p) => p.id === initial.projectId)?.name;

  return (
    <CloudDialog
      title={initial.id ? '클라우드 항목 수정' : '클라우드 등록'}
      onClose={onClose}
    >
      <FormProvider {...form}>
        <form
          ref={formRef}
          onSubmit={form.handleSubmit(save)}
          className="flex flex-col gap-4"
        >
          <UsageTargetFields
            accounts={accounts}
            projects={projects}
            onAddAccount={() => setIsAddingAccount(true)}
          />
          <TextField
            id="cloud-usage-service"
            name="service"
            label="서비스 이름"
            required={isEtc}
            placeholder={
              isEtc
                ? '예: Google OAuth, 카카오맵 API'
                : '비우면 플랫폼 이름 (예: Cloud Run)'
            }
          />
          {URL_FIELDS.map(({ name, label }) => (
            <TextField
              key={name}
              id={`cloud-usage-${name}`}
              name={name}
              label={label}
              inputMode="url"
              placeholder="https://"
            />
          ))}
          <BillingFields
            idPrefix="cloud-usage"
            priceLabel="따로 내는 요금 (도메인 등)"
          />
          <TextField
            id="cloud-usage-memo"
            name="memo"
            label="메모"
            placeholder="비밀번호와 키는 적지 마세요"
          />
          <CloudFormFooter
            isSubmitting={isSubmitting}
            deletion={
              initial.id
                ? {
                    name: `${projectName} ${CLOUD_ROLE_LABEL[initial.role!]}`,
                    onDelete: remove,
                    isPending: deleteUsage.isPending,
                  }
                : undefined
            }
          />
        </form>
      </FormProvider>
      {isAddingAccount && (
        <AccountFormDialog
          onSaved={({ id }) =>
            form.setValue('accountId', id, { shouldValidate: true })
          }
          onClose={() => setIsAddingAccount(false)}
        />
      )}
    </CloudDialog>
  );
};
