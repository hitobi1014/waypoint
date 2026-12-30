import { useRef, type ReactNode } from 'react';
import { Kbd } from '@/components/Kbd.tsx';
import { PixelIcon } from '@/components/pixel/PixelIcon.tsx';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command.tsx';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { Shortcut } from '@/hooks/usePageShortcuts.ts';
import { MENU_GROUPS } from '@/layouts/menus.ts';
import { matchesKoreanSearch } from '@/lib/searchUtils.ts';

interface MenuSearchDialogProps {
  open: boolean;
  createShortcuts: Shortcut[];
  onMove: (path: string) => void;
  onShowGuide: () => void;
  onClose: () => void;
}

const CREATE_KEYWORDS = ['추가', '생성', '만들기'];

// 라벨 검색과 같은 기준: 일부 글자나 초성으로 찾는다
const filterMenu = (value: string, search: string, keywords: string[] = []) =>
  [value, ...keywords].some((text) => matchesKoreanSearch(text, search))
    ? 1
    : 0;

/** Ctrl/⌘ + K 로 여는 메뉴 검색 */
export const MenuSearchDialog = ({
  open,
  createShortcuts,
  onMove,
  onShowGuide,
  onClose,
}: MenuSearchDialogProps) => {
  const isPickedRef = useRef(false);

  const pick = (action: () => void) => {
    isPickedRef.current = true;
    onClose();
    action();
  };

  const renderItem = (
    label: string,
    keywords: string[] | undefined,
    keyText: string | undefined,
    icon: ReactNode,
    action: () => void,
  ) => (
    <CommandItem
      key={label}
      value={label}
      keywords={keywords}
      indicator={icon}
      onSelect={() => pick(action)}
      className="min-h-11"
    >
      <span className="flex-1">{label}</span>
      {keyText && <Kbd>{keyText}</Kbd>}
    </CommandItem>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => !isOpen && onClose()}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) isPickedRef.current = false;
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="top-24 translate-y-0 p-0 md:max-w-lg"
        // 메뉴를 골랐으면 옮겨 간 화면에서 포커스를 빼앗지 않는다
        finalFocus={() => !isPickedRef.current}
      >
        <DialogTitle className="sr-only">메뉴 검색</DialogTitle>
        <Command label="메뉴 검색" loop filter={filterMenu}>
          <CommandInput placeholder="메뉴 이름" />
          <CommandList className="max-h-[min(26rem,60dvh)]">
            <CommandEmpty>찾는 메뉴가 없습니다</CommandEmpty>
            <CommandGroup heading="화면 이동">
              {MENU_GROUPS.flat().map((menu) =>
                renderItem(
                  menu.label,
                  menu.keywords,
                  menu.digit,
                  <PixelIcon name={menu.icon} />,
                  () => onMove(menu.path),
                ),
              )}
              {renderItem(
                '활동 기록',
                ['경험치', 'EXP', '잔디'],
                undefined,
                <PixelIcon name="clock" />,
                () => onMove('/my/activity'),
              )}
              {renderItem(
                '업데이트 소식',
                ['설정', '버전', '새 기능', 'update'],
                undefined,
                <PixelIcon name="download" />,
                () => onMove('/my/updates'),
              )}
            </CommandGroup>
            <CommandGroup heading="새로 만들기">
              {createShortcuts.map((shortcut) =>
                renderItem(
                  shortcut.label,
                  CREATE_KEYWORDS,
                  shortcut.keyText,
                  <PixelIcon name="plus" />,
                  shortcut.action,
                ),
              )}
            </CommandGroup>
            <CommandGroup heading="도움말">
              {renderItem(
                '단축키 보기',
                ['키보드', '도움말', 'shortcut'],
                '?',
                <PixelIcon name="zap" />,
                onShowGuide,
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
};
