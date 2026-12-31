import type { AssistAction, AssistState } from './assistTarget';

// 마크다운 원문(textarea)에서 서식 버튼이 하는 일을 글자 바꾸기로 계산한다

export interface TextSelection {
  value: string;
  start: number;
  end: number;
}

/** from~to 를 insert 로 바꾸고 start~end 를 선택한다 */
export interface TextEdit {
  from: number;
  to: number;
  insert: string;
  start: number;
  end: number;
}

type ListKind = 'bullet' | 'ordered' | 'task';
const LIST_KINDS: ListKind[] = ['bullet', 'ordered', 'task'];

const LIST_REGEX = /^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s+)?/;
const HEADING_REGEX = /^(#{1,6})\s+/;
const MAX_HEADING = 3;

const parseListLine = (line: string) => {
  const match = LIST_REGEX.exec(line);
  if (!match) return null;
  const [prefix, indent, marker, space, checkbox] = match;
  let kind: ListKind = 'bullet';
  if (/\d/.test(marker)) kind = 'ordered';
  else if (checkbox) kind = 'task';
  return {
    kind,
    indent: indent.length,
    // 하위 항목은 부모의 글자가 시작하는 칸까지 들여써야 한다 ("- " 는 2칸, "1. " 은 3칸)
    childIndent: indent.length + marker.length + space.length,
    prefix,
  };
};

const getLineRange = ({ value, start, end }: TextSelection) => {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  // 다음 줄 맨 앞에서 끝난 선택은 그 줄을 포함하지 않는다
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end;
  const newline = value.indexOf('\n', last);
  return { from, to: newline === -1 ? value.length : newline };
};

/** 위쪽 줄에서 부모가 될 항목을 찾는다. 빈 줄은 건너뛰고, 목록이 끊기면 멈춘다 */
const findListItemAbove = (
  value: string,
  from: number,
  matches: (indent: number) => boolean,
) => {
  const lines = value.slice(0, Math.max(0, from - 1)).split('\n');
  if (from === 0) return null;
  for (const line of lines.reverse()) {
    if (!line.trim()) continue;
    const item = parseListLine(line);
    if (item && matches(item.indent)) return item;
    if (!item && !/^\s/.test(line)) return null;
  }
  return null;
};

/** 선택한 첫 항목을 몇 칸으로 옮길지. 옮길 수 없으면 null */
const getTargetIndent = (
  selection: TextSelection,
  action: 'indent' | 'outdent',
) => {
  const { from, to } = getLineRange(selection);
  const first = parseListLine(selection.value.slice(from, to).split('\n')[0]);
  if (!first) return null;

  if (action === 'outdent') {
    if (first.indent === 0) return null;
    const isParent = (indent: number) => indent < first.indent;
    const parent = findListItemAbove(selection.value, from, isParent);
    return { current: first.indent, next: parent?.indent ?? 0 };
  }
  const isSibling = (indent: number) => indent <= first.indent;
  const above = findListItemAbove(selection.value, from, isSibling);
  // 바로 위 형제의 하위로만 들어갈 수 있다
  if (!above || above.childIndent <= first.indent) return null;
  return { current: first.indent, next: above.childIndent };
};

/** 줄마다 앞부분을 바꾼다. 커서는 같은 글자 옆에 남긴다 */
const editLines = (
  selection: TextSelection,
  transform: (line: string, index: number) => string,
): TextEdit => {
  const { from, to } = getLineRange(selection);
  const before = selection.value.slice(from, to);
  const oldLines = before.split('\n');
  const newLines = oldLines.map(transform);
  const insert = newLines.join('\n');
  const firstDelta = newLines[0].length - oldLines[0].length;
  const start = Math.max(from, selection.start + firstDelta);
  const end = Math.max(start, selection.end + insert.length - before.length);
  return { from, to, insert, start, end };
};

const toggleList = (selection: TextSelection, kind: ListKind) => {
  const { from, to } = getLineRange(selection);
  const lines = selection.value.slice(from, to).split('\n');
  const isTarget = (line: string) => lines.length === 1 || !!line.trim();
  const isOn = lines
    .filter(isTarget)
    .every((line) => parseListLine(line)?.kind === kind);
  let number = 0;

  return editLines(selection, (line) => {
    if (!isTarget(line)) return line;
    const item = parseListLine(line);
    const indent = /^\s*/.exec(line)![0];
    const text = line
      .slice(item ? item.prefix.length : indent.length)
      .replace(HEADING_REGEX, '');
    if (isOn) return indent + text;
    number += 1;
    const marker = { bullet: '- ', ordered: `${number}. `, task: '- [ ] ' };
    return indent + marker[kind] + text;
  });
};

/** 제목 없음 → # → ## → ### → 제목 없음 */
const cycleHeading = (selection: TextSelection) => {
  const { from, to } = getLineRange(selection);
  const firstLine = selection.value.slice(from, to).split('\n')[0];
  const level = HEADING_REGEX.exec(firstLine)?.[1].length ?? 0;
  const prefix = level >= MAX_HEADING ? '' : `${'#'.repeat(level + 1)} `;
  return editLines(selection, (line) =>
    line.trim() || line === firstLine
      ? prefix + line.replace(HEADING_REGEX, '')
      : line,
  );
};

const hasMark = ({ value, start, end }: TextSelection, mark: string) =>
  value.slice(start - mark.length, start) === mark &&
  value.slice(end, end + mark.length) === mark;

const toggleMark = (selection: TextSelection, mark: string): TextEdit => {
  const { value, start, end } = selection;
  const text = value.slice(start, end);
  const size = mark.length;
  if (hasMark(selection, mark)) {
    return {
      from: start - size,
      to: end + size,
      insert: text,
      start: start - size,
      end: end - size,
    };
  }
  return {
    from: start,
    to: end,
    insert: mark + text + mark,
    start: start + size,
    end: end + size,
  };
};

export const getSourceEdit = (
  selection: TextSelection,
  action: Exclude<AssistAction, 'link'>,
): TextEdit | null => {
  switch (action) {
    case 'bullet':
    case 'ordered':
    case 'task':
      return toggleList(selection, action);
    case 'heading':
      return cycleHeading(selection);
    case 'bold':
      return toggleMark(selection, '**');
    case 'code':
      return toggleMark(selection, '`');
    case 'indent':
    case 'outdent': {
      const target = getTargetIndent(selection, action);
      if (!target) return null;
      const delta = target.next - target.current;
      return editLines(selection, (line) => {
        if (!line.trim()) return line;
        if (delta > 0) return ' '.repeat(delta) + line;
        return line.replace(new RegExp(`^\\s{0,${-delta}}`), '');
      });
    }
  }
};

export const getSourceLinkEdit = (
  { value, start, end }: TextSelection,
  url: string,
): TextEdit => {
  const insert = `[${value.slice(start, end) || url}](${url})`;
  const cursor = start + insert.length;
  return { from: start, to: end, insert, start: cursor, end: cursor };
};

export const getSourceState = (selection: TextSelection): AssistState => {
  const { from, to } = getLineRange(selection);
  const line = selection.value.slice(from, to).split('\n')[0];
  const kind = parseListLine(line)?.kind;
  const active: AssistAction[] = LIST_KINDS.filter((item) => item === kind);
  if (HEADING_REGEX.test(line)) active.push('heading');
  if (hasMark(selection, '**')) active.push('bold');
  if (hasMark(selection, '`')) active.push('code');

  const disabled = (['outdent', 'indent'] as const).filter(
    (action) => !getTargetIndent(selection, action),
  );
  return { active, disabled };
};
