import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import { useInstallPrompt } from '@/components/pwa/installPrompt.ts';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils.ts';

interface InstallAppButtonProps {
  className?: string;
}

// 설치할 수 없는 상태(이미 설치됨, 미지원 브라우저)에서는 아무것도 그리지 않는다
export const InstallAppButton = ({ className }: InstallAppButtonProps) => {
  const { canInstall, promptInstall } = useInstallPrompt();

  if (!canInstall) return null;

  return (
    <Button
      variant="ghost"
      className={cn('justify-start px-2', className)}
      onClick={() => void promptInstall()}
    >
      <PixelIcon name="download" className="size-6" />앱 설치
    </Button>
  );
};
