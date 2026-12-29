import {
  type AnyExtension,
  type JSONContent,
  type MarkdownParseHelpers,
  type MarkdownParseResult,
  type MarkdownRendererHelpers,
  type MarkdownToken,
  type RenderContext,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { formatDestination } from './linkDestination';

/** 확장을 고칠 때 this.parent 로 원래 구현을 부른다 */
interface ParseContext {
  parent?: (
    token: MarkdownToken,
    helpers: MarkdownParseHelpers,
  ) => MarkdownParseResult;
}

interface RenderContextWithParent {
  parent?: (
    node: JSONContent,
    helpers: MarkdownRendererHelpers,
    context: RenderContext,
  ) => string;
}

// 문단: 이미지만 있는 줄도 문단으로 감싼다 (이미지가 inline 노드라 그대로 두면 스키마 오류)
const customizeParagraph = (paragraph: AnyExtension) =>
  paragraph.extend({
    parseMarkdown(
      this: ParseContext,
      token: MarkdownToken,
      helpers: MarkdownParseHelpers,
    ) {
      const tokens = token.tokens ?? [];
      return tokens.length === 1 && tokens[0].type === 'image'
        ? helpers.createNode(
            'paragraph',
            undefined,
            helpers.parseInline(tokens),
          )
        : (this.parent?.(token, helpers) ?? []);
    },
  });

// 줄바꿈: 원문의 단순 줄바꿈(soft)과 강제 줄바꿈(줄 끝 공백 2칸)을 구분해서 저장한다.
// 글자 '\n' 로 두면 그 문단에 입력하는 순간 브라우저가 공백으로 바꿔 줄이 합쳐진다
const customizeHardBreak = (hardBreak: AnyExtension) =>
  hardBreak.extend({
    addAttributes: () => ({
      soft: {
        default: false,
        parseHTML: (element: HTMLElement) => element.hasAttribute('data-soft'),
        renderHTML: ({ soft }: { soft: boolean }) =>
          soft ? { 'data-soft': '' } : {},
      },
    }),
  });

// 제목: 끝의 # 는 닫는 기호로 읽혀 사라지므로 이스케이프한다
const customizeHeading = (heading: AnyExtension) =>
  heading.extend({
    renderMarkdown(
      this: RenderContextWithParent,
      node: JSONContent,
      helpers: MarkdownRendererHelpers,
      context: RenderContext,
    ) {
      const markdown = this.parent?.(node, helpers, context) ?? '';
      return markdown.replace(/^(#+ (?:.*\s)?)(#+\s*)$/, '$1\\$2');
    },
  });

// 코드 블록: 내용에 ``` 이 있으면 바깥 기호를 더 길게 써서 중간에 닫히지 않게 한다
const customizeCodeBlock = (codeBlock: AnyExtension) =>
  codeBlock.extend({
    renderMarkdown: (node: JSONContent) => {
      const code = (node.content ?? []).map(({ text }) => text).join('');
      const runs = code.match(/`{3,}/g) ?? [];
      const fence = '`'.repeat(
        Math.max(3, ...runs.map((run) => run.length + 1)),
      );
      return `${fence}${node.attrs?.language ?? ''}\n${code}\n${fence}`;
    },
  });

// 링크: [![배지](이미지)](주소) 의 바깥 주소를 이미지 노드에 담고, 공백이 있는 주소를 <> 로 감싼다
const customizeLink = (link: AnyExtension) =>
  link.extend({
    parseMarkdown(
      this: ParseContext,
      token: MarkdownToken,
      helpers: MarkdownParseHelpers,
    ) {
      const tokens = token.tokens ?? [];
      if (tokens.length !== 1 || tokens[0].type !== 'image') {
        return this.parent?.(token, helpers) ?? [];
      }
      const [image] = helpers.parseInline(tokens);
      return {
        ...image,
        attrs: {
          ...image.attrs,
          linkHref: token.href,
          linkTitle: token.title || null,
        },
      };
    },
    renderMarkdown: (node: JSONContent, helpers: MarkdownRendererHelpers) =>
      `[${helpers.renderChildren(node.content ?? node)}](${formatDestination(node.attrs?.href, node.attrs?.title)})`,
  });

// 코드: 굵은 코드(**`a`**)처럼 다른 서식과 함께 쓸 수 있게 한다 (기본은 함께 쓰지 못함)
const customizeCode = (code: AnyExtension) => code.extend({ excludes: '' });

const customizers: Record<string, (extension: AnyExtension) => AnyExtension> = {
  paragraph: customizeParagraph,
  heading: customizeHeading,
  hardBreak: customizeHardBreak,
  code: customizeCode,
  codeBlock: customizeCodeBlock,
  link: customizeLink,
};

/** 마크다운을 잃지 않게 일부 확장을 고친 StarterKit */
export const MarkdownStarterKit = StarterKit.extend({
  addExtensions() {
    const extensions: AnyExtension[] = this.parent?.() ?? [];
    return extensions.map((extension) => {
      const customize = customizers[extension.name];
      return customize ? customize(extension) : extension;
    });
  },
});
