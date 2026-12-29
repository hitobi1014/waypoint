import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { IconTooltip } from '@/components/pixel/IconTooltip.tsx';
import { useInstallPrompt } from '@/components/pwa/installPrompt.ts';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils.ts';

interface InstallAppButtonProps {
  className?: string;
  /** 아이콘만 보이고 이름은 툴팁으로 띄운다 */
  iconOnly?: boolean;
}

// 설치할 수 없는 상태(이미 설치됨, 미지원 브라우저)에서는 아무것도 그리지 않는다
export const InstallAppButton = ({
  className,
  iconOnly = false,
}: InstallAppButtonProps) => {
  const { canInstall, promptInstall } = useInstallPrompt();

  if (!canInstall) return null;

  return (
    <IconTooltip
      label="앱 설치"
      disabled={!iconOnly}
      render={
        <Button
          variant="ghost"
          className={cn(
            'px-2',
            iconOnly ? 'justify-center' : 'justify-start',
            className,
          )}
          onClick={() => void promptInstall()}
        />
      }
    >
      <PixelIcon name="download" className="size-6" />
      <span className={cn(iconOnly && 'sr-only')}>앱 설치</span>
    </IconTooltip>
  );
};
