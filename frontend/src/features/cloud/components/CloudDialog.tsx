import type { ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface CloudDialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * 모바일에서는 아래에 붙는 창. 열 때마다 새로 마운트해 폼을 초기화한다.
 * 열의 최소 폭을 0 으로 두어 긴 계정 이름이 창을 밀어내지 않게 한다
 */
export const CloudDialog = ({ title, onClose, children }: CloudDialogProps) => (
  <Dialog open onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="grid-cols-[minmax(0,1fr)] max-md:top-auto max-md:bottom-0 max-md:left-0 max-md:max-h-[90dvh] max-md:w-full max-md:max-w-full max-md:translate-x-0 max-md:translate-y-0 max-md:pb-[calc(1rem+env(safe-area-inset-bottom))] md:max-w-xl md:p-6">
      <DialogHeader>
        <DialogTitle className="pr-8 leading-6 break-keep">{title}</DialogTitle>
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
);
