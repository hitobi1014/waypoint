// 백엔드 enum 과 같아야 한다. 배열 순서가 화면에 보이는 순서
export const TECH_CATEGORIES = [
  'LANGUAGE',
  'FRONTEND',
  'BACKEND',
  'DATABASE',
  'INFRA',
  'DEVOPS',
  'TOOL',
  'ETC',
] as const;

export type TechCategory = (typeof TECH_CATEGORIES)[number];

export const TECH_CATEGORY_LABEL: Record<TechCategory, string> = {
  LANGUAGE: '언어',
  FRONTEND: '프론트엔드',
  BACKEND: '백엔드',
  DATABASE: '데이터베이스',
  INFRA: '인프라',
  DEVOPS: 'DevOps',
  TOOL: '도구',
  ETC: '기타',
};
