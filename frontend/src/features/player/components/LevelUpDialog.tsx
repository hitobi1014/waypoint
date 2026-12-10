import type { Equipment } from '@/components/pixel/mascot/items.ts';
import { Mascot } from '@/components/pixel/Mascot.tsx';
import type { MascotStage } from '@/components/pixel/mascot/stages.ts';
import { Button } from '@/components/ui/button.tsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog.tsx';
import { cn } from '@/lib/utils.ts';

const EVOLUTION_MESSAGE: Record<MascotStage, string> = {
  1: '',
  2: '머리에 새싹이 돋았어요',
  3: '파란 슬라임이 됐어요',
  4: '왕관을 쓰고 동료가 생겼어요',
  5: '금빛으로 빛나기 시작했어요',
};

interface LevelUpDialogProps {
  level: number;
  stage: MascotStage;
  effectsEnabled: boolean;
  equipment: Equipment;
  onClose: () => void;
}

/** 진화한 레벨업에만 뜨는 큰 창 */
export const LevelUpDialog = ({
  level,
  stage,
  effectsEnabled,
  equipment,
  onClose,
}: LevelUpDialogProps) => (
  <Dialog open onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="sm:max-w-sm" showCloseButton={false}>
      <div className="flex flex-col items-center gap-6 py-4 text-center">
        <DialogTitle className="text-primary text-xl">LEVEL UP!</DialogTitle>
        <Mascot
          state="done"
          stage={stage}
          equipment={equipment}
          scale={8}
          decorative
          // 연출을 끄면 움직임만 없앤다
          className={cn(
            'mt-6',
            !effectsEnabled && 'animate-none [&_*]:animate-none',
          )}
        />
        <DialogDescription>
          LV {level} · {EVOLUTION_MESSAGE[stage]}
        </DialogDescription>
        <Button onClick={onClose}>확인</Button>
      </div>
    </DialogContent>
  </Dialog>
);
