const FENCE_REGEX = /^ {0,3}(`{3,}|~{3,})/;
// [^1]: 각주 내용
const FOOTNOTE_DEFINITION_REGEX = /^ {0,3}\[\^[^\]\s]+\]:/;

/** 각주 정의가 있는 글인지. 서식 편집기는 각주를 보여주지 못해 원문 보기로 연다 */
export const hasFootnote = (markdown: string) => {
  let fence: string | null = null; // 열려 있는 코드 블록의 기호

  for (const line of markdown.split('\n')) {
    const marker = FENCE_REGEX.exec(line)?.[1];
    if (fence) {
      if (marker?.startsWith(fence)) fence = null;
    } else if (marker) {
      fence = marker;
    } else if (FOOTNOTE_DEFINITION_REGEX.test(line)) {
      return true;
    }
  }
  return false;
};
