export interface DocumentTemplate {
  key: string;
  name: string;
  description: string;
  content: string;
}

const sections = (...titles: string[]) =>
  titles.map((title) => `## ${title}\n\n`).join('');

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    key: 'blank',
    name: '빈 문서',
    description: '아무것도 채우지 않음',
    content: '',
  },
  {
    key: 'plan',
    name: '기획',
    description: '목표 · 범위 · 주요 기능 · 리스크',
    content:
      sections('목표') +
      '## 범위\n\n- 포함: \n- 제외: \n\n' +
      sections('주요 기능', '리스크와 미정'),
  },
  {
    key: 'decision',
    name: '방향성·결정',
    description: '배경 · 선택지 · 결정 · 이유',
    content: sections('배경', '선택지', '결정', '이유'),
  },
  {
    key: 'retro',
    name: '회고',
    description: '잘한 점 · 아쉬운 점 · 배운 것 · 다음에 할 것',
    content: sections('잘한 점', '아쉬운 점', '배운 것', '다음에 할 것'),
  },
  {
    key: 'memo',
    name: '메모',
    description: '날짜 · 내용 · 후속 작업',
    content: sections('날짜', '내용', '후속 작업'),
  },
];

export const findTemplate = (key: string | null) =>
  DOCUMENT_TEMPLATES.find((template) => template.key === key) ??
  DOCUMENT_TEMPLATES[0];
