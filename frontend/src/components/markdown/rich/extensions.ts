import type { AnyExtension } from '@tiptap/react';
import { Highlight } from '@tiptap/extension-highlight';
import { TableRow } from '@tiptap/extension-table';
import { ImageNode } from './ImageNode';
import {
  MarkdownBulletList,
  MarkdownListItem,
  MarkdownOrderedList,
  MarkdownTaskItem,
  MarkdownTaskList,
} from './listExtensions';
import { MarkdownStarterKit } from './starterKit';
import {
  MarkdownTable,
  MarkdownTableCell,
  MarkdownTableHeader,
} from './tableExtensions';

/** 편집기와 마크다운 변환(markdownCodec)이 함께 쓰는 문법 목록 */
export const markdownExtensions: AnyExtension[] = [
  MarkdownStarterKit.configure({
    underline: false, // 마크다운에 없는 서식이라 저장할 수 없다
    // 목록은 아래에서 고친 것을 쓴다
    bulletList: false,
    orderedList: false,
    listItem: false,
    link: {
      openOnClick: false, // 링크 글자를 고치려고 누를 때 창이 열리지 않게 한다
      markdownLinks: true, // [글자](주소) 를 입력하면 링크로 바꾼다
    },
  }),
  Highlight,
  ImageNode,
  MarkdownBulletList,
  MarkdownOrderedList,
  MarkdownListItem,
  MarkdownTaskList,
  MarkdownTaskItem.configure({ nested: true }),
  MarkdownTable.configure({ renderWrapper: true }),
  TableRow,
  MarkdownTableHeader,
  MarkdownTableCell,
];
