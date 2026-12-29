import { cn } from '@/lib/utils.ts';

/** 읽기 화면(MarkdownView)과 서식 편집기가 함께 쓰는 본문 모양 */
export const PROSE_CLASS = cn(
  'prose prose-pixel max-w-none break-words',
  // 마지막 문단 아래, 첫 요소 위의 여백은 바깥 레이아웃이 정한다
  'prose-headings:mt-4 prose-headings:mb-2 [&>:first-child]:mt-0 [&>:last-child]:mb-0',
);
