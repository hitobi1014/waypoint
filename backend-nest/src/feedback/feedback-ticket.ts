import type { FeedbackRow } from '../db/schema/index.js';

const TYPE_LABEL = { BUG: '버그', IMPROVEMENT: '개선' } as const;

/**
 * 의견은 누구나 보낼 수 있으므로 링크, 이미지, HTML 로 읽히지 않게 한다.
 * (이미지가 살아 있으면 티켓을 여는 것만으로 외부 주소가 호출된다)
 */
const plain = (text: string): string => text.replace(/[\\[<]/g, '\\$&');

/** 티켓 설명. 답장 이메일은 개인정보라 넣지 않고 의견함에서만 보여 준다 */
export function ticketDescription(feedback: FeedbackRow): string {
  const quote = feedback.content
    .split(/\r\n|\r|\n/)
    // 줄 끝의 공백 두 개가 마크다운의 줄바꿈이다
    .map((line) => (line.trim() === '' ? '>' : `> ${plain(line.trimEnd())}  `))
    .join('\n')
    .trimEnd();
  const facts: Array<[string, string | null]> = [
    ['종류', TYPE_LABEL[feedback.type]],
    ['화면', feedback.screen],
    ['앱 버전', feedback.appVersion],
    ['OS', feedback.osVersion],
    ['기기', feedback.device],
    ['사진', feedback.photoKey === null ? null : '의견함에서 볼 수 있습니다'],
  ];
  const list = facts.flatMap(([name, value]) => (value === null ? [] : [`- ${name}: ${plain(value)}`])).join('\n');
  return `${quote}\n\n${list}\n\n의견함의 의견 #${feedback.id} 에서 만든 티켓입니다.`;
}
