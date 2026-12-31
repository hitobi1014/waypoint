import {
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type MouseEvent,
} from 'react';
import {
  Bold,
  Code,
  Heading,
  Link2,
  List,
  ListChecks,
  ListIndentDecrease,
  ListIndentIncrease,
  ListOrdered,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils.ts';
import type { AssistAction, AssistTarget } from './assistTarget';
import { AssistLinkInput } from './AssistLinkInput';

type Tool = { action: AssistAction; label: string; Icon: LucideIcon };

const TOOL_GROUPS: Tool[][] = [
  [
    { action: 'outdent', label: '내어쓰기', Icon: ListIndentDecrease },
    { action: 'indent', label: '들여쓰기', Icon: ListIndentIncrease },
  ],
  [
    { action: 'bullet', label: '글머리 목록', Icon: List },
    { action: 'ordered', label: '번호 목록', Icon: ListOrdered },
    { action: 'task', label: '체크리스트', Icon: ListChecks },
  ],
  [
    { action: 'heading', label: '제목', Icon: Heading },
    { action: 'bold', label: '굵게', Icon: Bold },
    { action: 'code', label: '코드', Icon: Code },
    { action: 'link', label: '링크', Icon: Link2 },
  ],
];

interface MarkdownAssistBarProps {
  target: AssistTarget;
  isSubmitting: boolean;
  onBlurOutside: (movedTo: EventTarget | null) => void;
}

/** 키보드 바로 위에 붙는 서식 버튼 줄. 저장 버튼은 오른쪽 끝에 고정한다 */
export const MarkdownAssistBar = ({
  target,
  isSubmitting,
  onBlurOutside,
}: MarkdownAssistBarProps) => {
  const { active, disabled } = useSyncExternalStore(
    target.subscribe,
    target.getState,
  );
  const [isLinkOpen, setIsLinkOpen] = useState(false);

  // 버튼을 눌러도 편집기가 포커스를 잃지 않게 한다 (잃으면 키보드가 닫힌다)
  const keepFocus = (e: MouseEvent) => {
    if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
  };
  const handleBlur = (e: FocusEvent) => onBlurOutside(e.relatedTarget);

  const handleTool = (action: AssistAction) => {
    if (disabled.includes(action)) return;
    if (action !== 'link') target.run(action);
    else if (active.includes('link')) target.removeLink();
    else setIsLinkOpen(true);
  };

  const closeLink = () => {
    target.focus();
    setIsLinkOpen(false);
  };

  return (
    <div
      data-markdown-assist
      className="flex items-center gap-2 px-2 py-1"
      onMouseDown={keepFocus}
      onBlur={handleBlur}
    >
      {isLinkOpen ? (
        <AssistLinkInput
          onSubmit={(url) => {
            closeLink();
            target.setLink(url);
          }}
          onClose={closeLink}
        />
      ) : (
        <>
          <div
            role="toolbar"
            aria-label="서식"
            // 오른쪽 끝을 흐리게 해 옆으로 더 있음을 알린다
            className="flex min-w-0 flex-1 [scrollbar-width:none] items-center overflow-x-auto overscroll-x-contain [mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)] pr-6"
          >
            {TOOL_GROUPS.map((tools, index) => (
              <div
                key={tools[0].action}
                className={cn(
                  'flex shrink-0 items-center',
                  index > 0 &&
                    'before:bg-px-line before:mx-0.5 before:h-6 before:w-0.5',
                )}
              >
                {tools.map(({ action, label, Icon }) => (
                  <button
                    key={action}
                    type="button"
                    aria-label={label}
                    aria-pressed={active.includes(action)}
                    // disabled 로 두면 눌렀을 때 편집기가 포커스를 잃는다
                    aria-disabled={disabled.includes(action)}
                    onClick={() => handleTool(action)}
                    className="active:bg-accent aria-pressed:bg-px-inset aria-pressed:text-primary grid h-11 w-10 place-items-center outline-none aria-disabled:opacity-35 aria-pressed:shadow-[inset_0_-2px_0_var(--px-mint)]"
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </button>
                ))}
              </div>
            ))}
          </div>
          <Button type="submit" disabled={isSubmitting}>
            저장
          </Button>
        </>
      )}
    </div>
  );
};
