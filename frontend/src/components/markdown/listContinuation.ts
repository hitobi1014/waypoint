export type ListAction =
  | { type: 'continue'; insert: string } // 커서 위치에 넣을 글자
  | { type: 'exit'; from: number; to: number }; // 지울 범위 (빈 항목에서 Enter)

const LIST_LINE_REGEX = /^([ \t]*)([-*+]|\d+\.) (\[[ xX]\] )?(.*)$/;

type ParsedLine = {
  indent: string;
  marker: string; // '-', '*', '+', '12.'
  checkbox: string | null; // '[x] ' 또는 null
  content: string;
  prefixLength: number; // 내용 앞까지의 길이 (커서 위치 판단용)
};

const parseListLine = (line: string): ParsedLine | null => {
  const match = LIST_LINE_REGEX.exec(line);
  if (!match) return null;

  const [, indent, marker, checkbox, content] = match;
  return {
    indent,
    marker,
    checkbox: checkbox ?? null, // 매칭 안 된 선택 그룹은 undefined
    content,
    prefixLength: line.length - content.length,
  };
};

// 커서 앞에 ``` 줄이 홀수 개면 아직 닫히지 않은 코드 블록 안이다
const isInCodeBlock = (textBefore: string) => {
  const fences = textBefore
    .split('\n')
    .filter((line) => line.trimStart().startsWith('```'));
  return fences.length % 2 === 1;
};

const nextMarker = (marker: string) =>
  marker.endsWith('.') ? `${parseInt(marker, 10) + 1}.` : marker;

export const getListAction = (
  value: string, // 전체 텍스트
  cursor: number, // 커서 위치
): ListAction | null => {
  if (cursor === 0) return null;

  // 현재 줄 찾기
  const lineStart = value.lastIndexOf('\n', cursor - 1) + 1;
  const nextNewline = value.indexOf('\n', cursor);
  const lineEnd = nextNewline === -1 ? value.length : nextNewline;

  // 줄 분해
  const parsed = parseListLine(value.slice(lineStart, lineEnd));
  if (!parsed) return null;
  if (cursor - lineStart < parsed.prefixLength) return null; // 커서가 기호 앞/중간
  if (isInCodeBlock(value.slice(0, lineStart))) return null;

  // 내용이 없는 항목에서 Enter: 목록 끝내기
  if (parsed.content.trim() === '') {
    return { type: 'exit', from: lineStart, to: lineEnd };
  }

  const checkbox = parsed.checkbox ? '[ ] ' : '';
  return {
    type: 'continue',
    insert: `\n${parsed.indent}${nextMarker(parsed.marker)} ${checkbox}`,
  };
};
