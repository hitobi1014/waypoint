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
    'flex items-center gap-1 rounded px-2 py-1 text-sm font-medium transition-colors',
    isActive
      ? 'bg-primary text-primary-foreground'
      : 'text-muted-foreground hover:text-foreground',
  );
