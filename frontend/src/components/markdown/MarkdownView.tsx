import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkFlexibleMarkers from 'remark-flexible-markers';
import { cn } from '@/lib/utils.ts';

// 렌더링마다 새 배열을 만들지 않도록 바깥에 둔다
// gfm: 표, 체크리스트, 취소선 / flexible-markers: ==형광펜==
const remarkPlugins = [remarkGfm, remarkFlexibleMarkers];

const components: Components = {
  // 링크는 새 탭에서 연다. noopener: 열린 페이지가 이 창을 조작하지 못하게 한다
  a: ({ href, title, children }) => (
    <a href={href} title={title} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  // 이미지는 아직 지원하지 않는다 (외부 주소를 불러오지 않도록 글자로만 보여준다)
  img: ({ alt }) => (
    <span className="text-muted-foreground">
      [이미지{alt ? `: ${alt}` : ''}]
    </span>
  ),
};

interface MarkdownViewProps {
  /** 마크다운 원문 */
  children: string;
  className?: string;
}

/**
 * 마크다운을 화면에 보여준다 (읽기 전용).
 * 원문에 섞인 HTML 은 렌더링하지 않고 글자로 보여주며, javascript: 링크는 막는다.
 */
export function MarkdownView({ children, className }: MarkdownViewProps) {
  return (
    <div
      className={cn(
        'prose prose-pixel max-w-none break-words',
        // 마지막 문단 아래, 첫 요소 위의 여백은 바깥 레이아웃이 정한다
        'prose-headings:mt-4 prose-headings:mb-2 [&>:first-child]:mt-0 [&>:last-child]:mb-0',
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={remarkPlugins} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
