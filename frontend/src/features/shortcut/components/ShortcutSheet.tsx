import { Kbd } from '@/components/Kbd.tsx';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { Shortcut } from '@/hooks/usePageShortcuts.ts';
import { isMac } from '@/lib/platform.ts';

interface ShortcutSheetProps {
  open: boolean;
  /** 지금 화면에서만 되는 단축키 */
  pageShortcuts: Shortcut[];
  createShortcuts: Shortcut[];
  menuShortcuts: Shortcut[];
  layoutShortcuts: Shortcut[];
  onClose: () => void;
}

const MOD_KEY = isMac ? '⌘' : 'Ctrl';

const toRows = (shortcuts: Shortcut[]) =>
  shortcuts.map(({ label, keyText }) => ({ label, keys: [keyText] }));

/** Shift + ? 로 여는 단축키 안내 */
export const ShortcutSheet = ({
  open,
  pageShortcuts,
  createShortcuts,
  menuShortcuts,
  layoutShortcuts,
  onClose,
}: ShortcutSheetProps) => {
  const groups = [
    { title: '이 화면', rows: toRows(pageShortcuts) },
    {
      title: '어디서나',
      rows: [
        { label: '단축키 보기', keys: ['Shift', '?'] },
        { label: '메뉴 검색', keys: [MOD_KEY, 'K'] },
        ...toRows(layoutShortcuts),
      ],
    },
    { title: '새로 만들기', rows: toRows(createShortcuts) },
    { title: '화면 이동', rows: toRows(menuShortcuts) },
    {
      title: '작성 화면과 창',
      rows: [
        { label: '저장', keys: [MOD_KEY, 'Enter'] },
        { label: '창 닫기', keys: ['Esc'] },
      ],
    },
  ].filter(({ rows }) => rows.length > 0);

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="gap-0 overflow-y-auto">
        <SheetHeader>
          <SheetTitle>단축키</SheetTitle>
          <SheetDescription>
            한 글자 단축키는 입력 중이거나 창이 열려 있을 때, 작성 화면에서는
            동작하지 않아요.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 px-4 pb-4">
          {groups.map(({ title, rows }) => (
            <section key={title}>
              <h3 className="text-primary mb-1">{title}</h3>
              <dl>
                {rows.map(({ label, keys }) => (
                  <div
                    key={`${label} ${keys.join(' ')}`}
                    className="border-px-line flex min-h-10 items-center justify-between gap-3 border-b-2"
                  >
                    <dt>{label}</dt>
                    <dd className="flex shrink-0 gap-2">
                      {keys.map((key) => (
                        <Kbd key={key}>{key}</Kbd>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};
