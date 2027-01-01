export type ReleaseChangeType = 'added' | 'improved' | 'fixed';

export interface ReleaseNote {
  version: string;
  /** yyyy-MM-dd */
  date: string;
  changes: { type: ReleaseChangeType; text: string }[];
}

/**
 * 설정 > 업데이트 소식에 나오는 내용. 최신 버전을 맨 앞에 추가한다 (맨 앞이 앱의 현재 버전이 된다).
 * 사용자가 화면에서 알아챌 수 있는 변경만 적는다.
 */
export const RELEASE_NOTES: [ReleaseNote, ...ReleaseNote[]] = [
  {
    version: '1.10.0',
    date: '2027-01-02',
    changes: [
      {
        type: 'added',
        text: '티켓 페이지에서 F를 누르면 검색창으로 이동합니다. 기존의 /도 그대로 쓸 수 있습니다.',
      },
    ],
  },
  {
    version: '1.9.0',
    date: '2027-01-02',
    changes: [
      {
        type: 'added',
        text: '티켓 칸반과 리스트에서 검색하면 서브태스크도 함께 찾습니다. 평소에도 보고 싶으면 필터 옆의 서브태스크 표시를 켜세요. 완료한 서브태스크는 나오지 않습니다.',
      },
    ],
  },
  {
    version: '1.8.1',
    date: '2027-01-02',
    changes: [
      {
        type: 'improved',
        text: '새 티켓과 서브태스크를 만들 때 마감일이 오늘부터 2일 뒤로 채워집니다. 마일스톤 기간이나 부모 티켓의 마감일을 넘으면 그 안의 날짜로 맞추고, 직접 바꾸거나 지울 수 있습니다.',
      },
    ],
  },
  {
    version: '1.8.0',
    date: '2027-01-01',
    changes: [
      {
        type: 'added',
        text: '티켓 번호가 프로젝트마다 1번부터 이어집니다. 프로젝트 키를 붙여 WAY-12처럼 표시하고, 새 프로젝트를 만들 때 영문 3글자 키를 정합니다.',
      },
      {
        type: 'improved',
        text: '티켓 검색이 새 번호를 찾습니다. 12는 번호에 12가 들어간 모든 티켓을, way12나 WAY-12는 그 프로젝트의 티켓을 찾습니다. 예전 ID로는 찾지 않습니다.',
      },
      {
        type: 'improved',
        text: '클라우드 표의 빈 칸 전체를 눌러 등록할 수 있고, 이미 등록한 칸에도 + 버튼으로 OAuth나 외부 API 같은 항목을 더 넣을 수 있습니다.',
      },
      {
        type: 'improved',
        text: '모든 선택 목록의 모양을 픽셀 스타일로 맞췄습니다.',
      },
    ],
  },
  {
    version: '1.7.2',
    date: '2027-01-01',
    changes: [
      {
        type: 'fixed',
        text: '클라우드 등록 창에서 계정 이름이 길면 오른쪽이 잘리고 가로 스크롤이 생기던 문제를 고치고, 창을 더 넓게 했습니다.',
      },
    ],
  },
  {
    version: '1.7.1',
    date: '2027-01-01',
    changes: [
      {
        type: 'improved',
        text: '모든 날짜 입력란에 260130처럼 숫자만 적어도 2026-01-30으로 바뀝니다.',
      },
    ],
  },
  {
    version: '1.7.0',
    date: '2026-12-31',
    changes: [
      {
        type: 'added',
        text: '새 의견이 들어오면 프로젝트 메뉴와 프로젝트 목록에 새 의견 수가 표시됩니다. 의견을 확인함이나 보류로 바꾸면 사라집니다.',
      },
      {
        type: 'added',
        text: '티켓 화면에 검색창이 생겼습니다. 제목 일부나 티켓 ID로 찾을 수 있고, / 키를 누르면 바로 입력할 수 있습니다.',
      },
    ],
  },
  {
    version: '1.6.0',
    date: '2026-12-31',
    changes: [
      {
        type: 'added',
        text: '클라우드 메뉴가 생겼습니다. 프로젝트마다 어느 플랫폼의 어느 계정과 플랜을 쓰는지 한눈에 보고, 콘솔과 로그 화면으로 바로 갈 수 있습니다.',
      },
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-31',
    changes: [
      {
        type: 'added',
        text: '프로젝트에 의견 탭이 생겼습니다. 앱 사용자가 보낸 버그와 개선 의견을 모아 보고, 바로 티켓으로 만들 수 있습니다.',
      },
    ],
  },
  {
    version: '1.4.1',
    date: '2026-12-31',
    changes: [
      {
        type: 'improved',
        text: '티켓 작성, 수정 화면에서 상태와 우선순위를 앞에 두고, 모바일에서는 입력란을 더 넓게 했습니다.',
      },
      {
        type: 'improved',
        text: '선택란과 날짜 입력란의 배경색을 다른 입력란과 맞췄습니다.',
      },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-31',
    changes: [
      {
        type: 'added',
        text: '모바일에서 마크다운을 입력할 때 키보드 위에 들여쓰기, 목록, 체크리스트, 링크 같은 서식 버튼이 나옵니다.',
      },
      {
        type: 'improved',
        text: '티켓을 만들거나 수정할 때 상태를 한 줄 버튼으로 바로 고릅니다.',
      },
      {
        type: 'improved',
        text: '모바일 상세 화면의 수정, 삭제 버튼을 모두 오른쪽 위로 모았습니다.',
      },
      {
        type: 'fixed',
        text: '모바일에서 우선순위의 긴급 버튼이 상자 밖으로 나가던 문제를 고쳤습니다.',
      },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-30',
    changes: [
      {
        type: 'added',
        text: '사이드 패널을 접고 펴는 단축키 ] 를 추가했습니다.',
      },
      {
        type: 'improved',
        text: '모바일에서 글을 입력할 때 커서가 있는 줄이 키보드 바로 위에 오도록 했습니다.',
      },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-30',
    changes: [
      {
        type: 'added',
        text: '티켓 상세의 서브태스크 제목 앞에 티켓 ID를 표시합니다.',
      },
      {
        type: 'fixed',
        text: '모바일에서 서브태스크 제목이 길면 티켓 상세 화면이 가로로 밀리던 문제를 고쳤습니다.',
      },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-30',
    changes: [
      {
        type: 'added',
        text: '새 버전이 나오면 자동으로 업데이트합니다. 글을 쓰는 중이면 마칠 때까지 기다립니다.',
      },
      {
        type: 'added',
        text: '설정에 업데이트 소식을 추가했습니다. 최신 버전이 아니면 여기서 직접 업데이트할 수 있습니다.',
      },
      {
        type: 'improved',
        text: '라벨과 마일스톤 알림 문구에서 이모지를 없앴습니다.',
      },
    ],
  },
];

export const APP_VERSION = RELEASE_NOTES[0].version;
