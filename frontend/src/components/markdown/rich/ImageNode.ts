import {
  InputRule,
  mergeAttributes,
  Node,
  type JSONContent,
} from '@tiptap/react';
import { formatDestination } from './linkDestination';

const IMAGE_INPUT_REGEX = /!\[([^[\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/;

const formatImage = ({ attrs }: JSONContent) => {
  const alt = String(attrs?.alt ?? '').replace(/[\\[\]]/g, '\\$&');
  const image = `![${alt}](${formatDestination(attrs?.src, attrs?.title)})`;
  // [![배지](이미지)](주소) 처럼 링크로 감싼 이미지
  return attrs?.linkHref
    ? `[${image}](${formatDestination(attrs.linkHref, attrs.linkTitle)})`
    : image;
};

/**
 * 이미지 문법을 잃지 않고 들고 있는 노드.
 * MarkdownView 와 같이 외부 주소를 불러오지 않고 [이미지: 대체글] 로만 보여준다.
 */
export const ImageNode = Node.create({
  name: 'image',
  priority: 1010, // 링크(1000)의 [글자](주소) 입력 규칙보다 먼저 봐야 한다
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: '' },
      title: { default: null },
      linkHref: { default: null },
      linkTitle: { default: null },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-markdown-image]',
        getAttrs: (element) =>
          JSON.parse(element.getAttribute('data-markdown-image') ?? '{}'),
      },
      {
        // 파일 내용이 통째로 들어간 data: 이미지는 글이 지나치게 커져서 받지 않는다
        tag: 'img[src]:not([src^="data:"])',
        getAttrs: (element) => ({
          src: element.getAttribute('src'),
          alt: element.getAttribute('alt') ?? '',
          title: element.getAttribute('title'),
        }),
      },
    ];
  },

  renderHTML({ node }) {
    const { alt } = node.attrs;
    return [
      'span',
      mergeAttributes({
        'data-markdown-image': JSON.stringify(node.attrs),
        class: 'text-muted-foreground',
      }),
      `[이미지${alt ? `: ${alt}` : ''}]`,
    ];
  },

  renderText: ({ node }) => formatImage({ attrs: node.attrs }),

  markdownTokenName: 'image',

  parseMarkdown: (token, helpers) =>
    helpers.createNode('image', {
      src: token.href ?? '',
      alt: token.text ?? '',
      title: token.title || null,
    }),

  renderMarkdown: (node) => formatImage(node),

  addInputRules() {
    return [
      // nodeInputRule 은 괄호로 묶은 부분(대체글)만 바꿔서, 문법 전체를 바꾸도록 직접 만든다
      new InputRule({
        find: IMAGE_INPUT_REGEX,
        handler: ({ state, range, match: [, alt, src, title] }) => {
          const image = this.type.create({ alt, src, title: title ?? null });
          state.tr.replaceWith(range.from, range.to, image);
        },
      }),
    ];
  },
});
