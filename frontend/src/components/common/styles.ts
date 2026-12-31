import { cn } from '@/lib/utils.ts';

/**
 * 뷰 전환 토글 그룹(그리드/리스트 등)의 버튼 하나에 적용할 클래스 문자열을 반환한다.
 *
 * @param isActive 현재 선택된 버튼인지 여부.
 *   `true`면 강조 스타일(`bg-primary`), `false`면 흐린 글자색에 hover 시 진하게 표시한다.
 * @returns `cn()`으로 합쳐진 Tailwind 클래스 문자열
 *
 * @example
 * <button className={getToggleButtonClass(viewMode === 'grid')}>그리드</button>
 */
export const getToggleButtonClass = (isActive: boolean) =>
  cn(
    'flex items-center gap-1 px-2 py-1 whitespace-nowrap max-md:min-h-11',
    isActive
      ? 'bg-primary text-primary-foreground'
      : 'text-muted-foreground hover:text-foreground',
  );

/** 선택 목록 창 (Select, 추천 목록이 있는 입력란). 입력란 아래에 같은 폭으로 펼친다 */
export const OPTION_POPUP_CLASS =
  'bg-popover text-popover-foreground pixel-border pixel-border-strong pixel-drop data-open:animate-in data-open:fade-in-0 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-closed:animate-out data-closed:fade-out-0 relative isolate z-50 max-h-[min(var(--available-height),20rem)] w-(--anchor-width) min-w-36 overflow-x-hidden overflow-y-auto scrollbar-subtle duration-100';

/** 선택 목록의 한 줄. 왼쪽은 커서(▷), 오른쪽은 선택 표시 자리 */
export const OPTION_ITEM_CLASS =
  "group/option data-highlighted:bg-accent data-selected:text-primary relative flex min-h-9 w-full cursor-pointer items-center gap-2 py-1.5 pr-9 pl-7 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 max-md:min-h-11 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
