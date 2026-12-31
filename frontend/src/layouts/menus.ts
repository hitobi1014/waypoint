import type { PixelIconName } from '@/components/pixel/pixelIcons.ts';

export interface MenuItem {
  path: string;
  icon: PixelIconName;
  label: string;
  /** 메뉴 검색에서 이름 말고도 찾을 수 있는 말 */
  keywords?: string[];
  /** 이 메뉴로 바로 가는 숫자 키 */
  digit?: string;
}

/** 사이드바 메뉴. 그룹 사이에는 점선 구분선이 표시된다 */
export const MENU_GROUPS: MenuItem[][] = [
  [
    {
      path: '/',
      icon: 'layout',
      label: '대시보드',
      keywords: ['홈', '요약', 'dashboard'],
      digit: '1',
    },
    {
      path: '/projects',
      icon: 'folder',
      label: '프로젝트',
      keywords: ['마일스톤', '문서', '기술스택', 'project'],
      digit: '2',
    },
    {
      path: '/tickets',
      icon: 'list',
      label: '티켓',
      keywords: ['칸반', '할 일', '이슈', '작업', 'ticket'],
      digit: '3',
    },
    {
      path: '/calendar',
      icon: 'calendar',
      label: '캘린더',
      keywords: ['달력', '일정', '마감일', 'calendar'],
      digit: '4',
    },
    {
      path: '/cloud',
      icon: 'cloud',
      label: '클라우드',
      keywords: ['계정', '플랜', '요금', '서버', '콘솔', '로그', 'cloud'],
    },
  ],
  [
    {
      path: '/my',
      icon: 'home',
      label: '내 캐릭터',
      keywords: ['마이', 'MY', '레벨', '장비', '설정', '효과', '프로필'],
      digit: '5',
    },
    {
      path: '/quests',
      icon: 'flag',
      label: '퀘스트',
      keywords: ['주간', 'quest'],
    },
    {
      path: '/achievements',
      icon: 'book',
      label: '도감',
      keywords: ['업적', '메달', '칭호'],
    },
    {
      path: '/labels',
      icon: 'tag',
      label: '라벨',
      keywords: ['태그', 'label'],
    },
  ],
];
