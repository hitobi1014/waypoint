import { PixelPanel } from '@/components/pixel/PixelPanel.tsx';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast.tsx';
import {
  useReissueFeedbackKey,
  useSetFeedbackEnabled,
} from '@/features/feedback/api/useFeedbackChannel.ts';
import { ConfirmDialog } from '@/features/feedback/components/ConfirmDialog.tsx';
import type { FeedbackChannel } from '@/features/feedback/types.ts';
import { showError } from '@/features/feedback/utils/showError.ts';

interface FeedbackChannelPanelProps {
  projectId: number;
  channel: FeedbackChannel;
}

/** 의견 받기를 켜고 끄고, 앱에 넣을 접수 키를 보여 준다 */
export const FeedbackChannelPanel = ({
  projectId,
  channel,
}: FeedbackChannelPanelProps) => {
  const setEnabled = useSetFeedbackEnabled(projectId);
  const reissueKey = useReissueFeedbackKey(projectId);
  const { enabled, accessKey } = channel;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(accessKey ?? '');
      toast.add({ type: 'success', description: '접수 키를 복사했습니다' });
    } catch {
      showError(null, '복사하지 못했습니다. 키를 직접 선택해 복사해주세요');
    }
  };

  const handleReissue = () =>
    reissueKey.mutate(undefined, {
      onSuccess: () =>
        toast.add({ type: 'success', description: '새 키를 발급했습니다' }),
      onError: (error) => showError(error, '발급하지 못했습니다'),
    });

  return (
    <PixelPanel
      title="의견 받기"
      actions={
        <Label className="flex min-h-8 items-center gap-3">
          {enabled ? '켜짐' : '꺼짐'}
          <Switch
            aria-label="의견 받기"
            checked={enabled}
            disabled={setEnabled.isPending}
            onCheckedChange={(checked) =>
              setEnabled.mutate(checked, {
                onError: (error) => showError(error, '바꾸지 못했습니다'),
              })
            }
          />
        </Label>
      }
      bodyClassName="flex flex-col gap-3"
    >
      <p className="text-muted-foreground">
        {enabled
          ? '앱에 이 접수 키를 넣으면 사용자가 보낸 의견이 아래에 쌓입니다.'
          : '켜면 앱에 넣을 접수 키가 나옵니다. 끄면 앱에서 보낸 의견을 받지 않습니다.'}
      </p>
      {enabled && accessKey && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <code className="bg-px-inset pixel-border flex-1 px-3 py-2 break-all select-all">
            {accessKey}
          </code>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1 md:flex-none"
              onClick={handleCopy}
            >
              복사
            </Button>
            <ConfirmDialog
              trigger={
                <Button variant="outline" className="flex-1 md:flex-none">
                  새로 발급
                </Button>
              }
              title="접수 키를 새로 발급하시겠습니까?"
              description="지금 키를 넣은 앱은 새 키로 업데이트하기 전까지 의견을 보낼 수 없습니다."
              confirmLabel="새로 발급"
              disabled={reissueKey.isPending}
              onConfirm={handleReissue}
            />
          </div>
        </div>
      )}
    </PixelPanel>
  );
};
