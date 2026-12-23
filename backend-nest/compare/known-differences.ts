import type { Difference } from './diff.ts';

export interface DifferenceContext {
  /** `GET /api/...` 형태의 요청 */
  request: string;
  kotlinStatus: number;
  nestStatus: number;
  kotlinBody: any;
  nestBody: any;
}

export interface KnownDifference {
  id: string;
  /** README "기존(Kotlin) 서버와 알려진 차이" 에 적힌 근거 */
  reason: string;
  /** 전역 규칙이면 모든 단계에 적용한다. 아니면 단계가 `allow: [id]` 로 지정해야 적용한다 */
  global: boolean;
  matches: (difference: Difference, context: DifferenceContext) => boolean;
}

const GENERIC_PARSE_MESSAGE = '요청 본문이 올바르지 않습니다';

/**
 * 의도적으로 허용한 차이. 여기 없는 차이는 전부 "설명되지 않은 차이"로 보고된다.
 * 새 항목을 넣을 때는 README 의 "알려진 차이"에도 근거를 적는다.
 */
export const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    id: 'HEALTH_GROUPS',
    global: true,
    reason: 'Spring actuator 만 내려주는 `groups` 목록. 소비자가 없다 (상태 코드와 `status` 는 같다)',
    matches: (d, c) => c.request.startsWith('GET /actuator/health') && d.path === '$.body.groups',
  },
  {
    id: 'FIELD_ERRORS',
    global: true,
    reason:
      '필수 필드 누락/enum/날짜 형식 오류: Kotlin 은 fieldErrors 없는 단일 메시지, Nest 는 항상 fieldErrors. 상태 코드와 error.code 는 같다',
    matches: (d, c) =>
      c.kotlinStatus === 400 &&
      c.nestStatus === 400 &&
      String(c.kotlinBody?.error?.message ?? '').startsWith(GENERIC_PARSE_MESSAGE) &&
      (d.path === '$.body.error.fieldErrors' || d.path === '$.body.error.message'),
  },
  {
    id: 'REJECTED_VALUE',
    global: true,
    reason:
      'fieldErrors[].rejectedValue 는 진단용이다. Kotlin 은 교차 검증(@AssertTrue)에서 `false`, 공백 검증에서 다듬은 값을 내려주고 Nest 는 생략하거나 원본을 내려준다',
    matches: (d) => /^\$\.body\.error\.fieldErrors\[\d+\]\.rejectedValue$/.test(d.path),
  },
  {
    id: 'TYPE_MISMATCH_MESSAGE',
    global: true,
    reason: '경로/쿼리 파라미터 타입 오류 메시지가 Java 타입명(long/Long) 대신 "정수"를 쓴다',
    matches: (d, c) =>
      d.path === '$.body.error.message' &&
      /^파라미터 '.+'의 타입이 올바르지 않습니다\. (long|Long) 타입이 필요합니다\.$/.test(
        String(c.kotlinBody?.error?.message),
      ) &&
      String(c.nestBody?.error?.message) ===
        String(c.kotlinBody?.error?.message).replace(/(long|Long) 타입/, '정수 타입'),
  },
  {
    id: 'SEQUENCE_GAPS',
    global: true,
    reason:
      '`INSERT … ON CONFLICT DO NOTHING` 은 충돌해도 시퀀스 값을 하나 쓴다. 같은 완료를 되돌렸다 다시 하는 흐름에서 Nest 의 EXP 이력/퀘스트 id 에 빈 번호가 생긴다. id 는 식별자일 뿐 값에 의미가 없다',
    matches: (d, c) =>
      (c.request.startsWith('GET /api/player/exp-events') && /^\$\.body\.data\[\d+\]\.id$/.test(d.path)) ||
      /^\$\.body\.data\.unseenQuests\[\d+\]\.id$/.test(d.path),
  },
  {
    id: 'MILESTONE_ORDER',
    global: false,
    reason: '마일스톤 목록은 Kotlin 이 정렬을 지정하지 않아(수정 후 순서가 바뀐다) Nest 는 id 순으로 고정했다',
    matches: () => true,
  },
  {
    id: 'DELETED_PROJECT_MILESTONES',
    global: false,
    reason: '삭제된 프로젝트의 마일스톤 목록: Kotlin 은 200 으로 내려주고 Nest 는 404 PROJECT_NOT_FOUND',
    matches: () => true,
  },
  {
    id: 'POSITION_ON_UPDATE',
    global: false,
    reason:
      '티켓 수정으로 칸반 컬럼을 옮길 때 position: Kotlin 은 Hibernate 자동 flush 때문에 자기 자신도 센 MAX 에 1을 더하고 Nest 는 다른 티켓의 MAX + 1. 컬럼 맨 끝에 놓이는 순서는 같다',
    matches: (d) => /\.position$/.test(d.path),
  },
];
