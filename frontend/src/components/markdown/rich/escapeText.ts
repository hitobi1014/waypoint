import { decodeHtmlEntities, encodeHtmlEntities } from '@tiptap/react';
import type { MarkdownManager } from '@tiptap/markdown';

type Marked = MarkdownManager['instance'];

/** 0: 원문 그대로, 1: 마크다운 기호에 \ 를 붙임, 2: 1 에 더해 < > & 도 바꿈 */
export type EscapeLevel = 0 | 1 | 2;

export interface TextEscape {
  level: EscapeLevel;
  /** 줄 맨 앞에서 목록, 제목 등으로 읽히는 기호도 막을지 */
  lines: boolean;
  /** 이 글자가 문단의 줄 맨 앞에서 시작하는지 */
  startsLine: boolean;
}

const LINE_START_REGEX =
  /^[ \t]*(?:([-+>#|=]|\*(?=\s|$)|`(?=``)|~(?=~~))|(\d{1,9})([.)]))/;
// 주소 안에 \ 를 넣으면 주소의 일부가 되어 버린다
const URL_REGEX = /((?:https?:\/\/|www\.)\S+)/;

const escapeLineStart = (line: string) =>
  line.replace(LINE_START_REGEX, (_, symbol, number, delimiter) =>
    symbol ? `\\${symbol}` : `${number}\\${delimiter}`,
  );

const escapeSymbols = (text: string, level: EscapeLevel) =>
  (level === 2 ? encodeHtmlEntities(text) : text)
    .replace(/[\\`*_[\]~]/g, '\\$&')
    .replace(/==/g, '\\=\\=')
    .replace(/!$/, '\\!'); // 뒤에 링크가 오면 이미지가 된다

export const escapeText = (text: string, escape: TextEscape) => {
  let result = text;
  if (escape.level > 0) {
    result = text
      .split(URL_REGEX)
      .map((part, i) => (i % 2 ? part : escapeSymbols(part, escape.level)))
      .join('');
  }
  if (escape.lines) {
    result = result
      .split('\n')
      .map((line, i) =>
        i > 0 || escape.startsLine ? escapeLineStart(line) : line,
      )
      .join('\n');
  }
  return result;
};

/** 다시 읽었을 때 서식 없이 같은 글자가 되는지 */
const readsAsText = (marked: Marked, markdown: string, expected: string) => {
  const tokens = marked.Lexer.lexInline(markdown, marked.defaults);
  let text = '';
  for (const token of tokens) {
    if (token.type === 'text') text += decodeHtmlEntities(token.text);
    else if (token.type === 'escape') text += token.text;
    // 주소만 쓴 글자(https://a.com)는 링크가 되어도 글자가 그대로다
    else if (token.type === 'link' && token.raw === token.text)
      text += token.raw;
    else return false;
  }
  return text === expected;
};

/** 글자를 지키는 가장 약한 이스케이프 단계. 평범한 글자(a < b, snake_case)는 원문 그대로 둔다 */
export const findEscapeLevel = (marked: Marked, text: string): EscapeLevel => {
  if (!/[\\`*_[\]~=&<>!:@.]/.test(text)) return 0;

  const options = { lines: false, startsLine: false };
  for (const level of [0, 1] as const) {
    if (readsAsText(marked, escapeText(text, { level, ...options }), text)) {
      return level;
    }
  }
  return 2;
};

/** 문단이 목록, 제목, 표처럼 다른 블록으로 읽히는지 */
export const readsAsOtherBlock = (marked: Marked, markdown: string) => {
  if (!/^[ \t]*(?:[-+*>#|=]|```|~~~|\d+[.)]|\t| {4})/m.test(markdown))
    return false;
  const tokens = marked.lexer(markdown);
  return tokens.length !== 1 || tokens[0].type !== 'paragraph';
};

/** 주소 글자만 써도 같은 링크로 읽히는지 (https://a.com 을 [주소](주소) 로 바꾸지 않기 위함) */
export const isBareLink = (
  marked: Marked,
  text: string,
  href: string,
  nextText: string,
) => {
  const following = /^\S*/.exec(nextText)?.[0] ?? '';
  const [token] = marked.Lexer.lexInline(text + following, marked.defaults);
  return token?.type === 'link' && token.raw === text && token.href === href;
};
