import type { JSONContent } from '@tiptap/react';
import { MarkdownManager } from '@tiptap/markdown';
import { escapeText } from './escapeText';
import { markdownExtensions } from './extensions';
import { prepareMarkdown, type PreparedNode } from './prepareMarkdown';

type EncodeText = (
  text: string,
  node: PreparedNode,
  parent?: JSONContent,
) => string;

const createManager = () => {
  const manager = new MarkdownManager({ extensions: markdownExtensions });

  manager.instance.use({
    tokenizer: {
      // MarkdownView 처럼 HTML 은 해석하지 않고 글자로 둔다. 해석하면 모르는 태그가 사라진다
      html: () => undefined,
      tag: () => undefined,
      // 참조 정의([1]: 주소)를 해석하면 정의가 있던 줄이 사라진다. 원문 글자로 남긴다
      def: () => undefined,
    },
  });

  // 기본 구현은 평범한 글자의 < & _ 까지 모두 이스케이프한다. 바꿀 수 있는 공개 설정이 없어
  // 내부 메서드를 감싼다 (Tiptap 을 올릴 때 이 메서드가 그대로인지 확인할 것)
  const internals = manager as unknown as { encodeTextForMarkdown: EncodeText };
  const encodeDefault = internals.encodeTextForMarkdown.bind(manager);
  internals.encodeTextForMarkdown = (text, node, parent) =>
    node.escape
      ? escapeText(text, node.escape)
      : encodeDefault(text, node, parent);

  return manager;
};

const manager = createManager();

/** 같은 서식이 겹친 경우(*a *b* c*) 하나만 남긴다. 겹치면 스키마 오류다 */
const uniqueMarks = (marks: JSONContent['marks']) =>
  marks?.filter(
    (mark, i) => marks.findIndex(({ type }) => type === mark.type) === i,
  );

/**
 * 읽은 결과를 편집기 스키마에 맞춘다.
 * 글자 속 줄바꿈은 단순 줄바꿈 노드로 바꾸고, 스키마 오류가 되는 빈 글자와 겹친 서식을 정리한다
 */
const normalizeParsed = (node: JSONContent): JSONContent => {
  if (!node.content || node.type === 'codeBlock') return node;
  return {
    ...node,
    content: node.content.flatMap((child) => {
      if (child.type !== 'text') return [normalizeParsed(child)];
      const marks = uniqueMarks(child.marks);
      return (child.text ?? '')
        .split('\n')
        .flatMap((text, i) => [
          ...(i > 0
            ? [{ type: 'hardBreak', attrs: { soft: true }, marks }]
            : []),
          ...(text ? [{ ...child, text, marks }] : []),
        ]);
    }),
  };
};

export const parseMarkdown = (markdown: string): JSONContent => {
  const doc = normalizeParsed(manager.parse(markdown.replace(/\r\n?/g, '\n')));
  return doc.content?.length
    ? doc
    : { type: 'doc', content: [{ type: 'paragraph' }] };
};

export const serializeMarkdown = (doc: JSONContent) =>
  manager
    .serialize(prepareMarkdown(manager.instance, doc))
    // 문서 끝의 빈 문단이 남기는 줄바꿈과 &nbsp;
    .replace(/(?:\n(?:&nbsp;)?)+$/, '');
