import type { Label } from '@/features/label/types.ts';

export const mockLabels: Label[] = [
  { id: 1, name: '버그', color: '#B91C1C', description: '동작 오류 및 결함' },
  { id: 2, name: 'Feature', color: '#1D4ED8', description: '신규 기능 개발' },
  { id: 3, name: '긴급', color: '#C2410C', description: null },
  {
    id: 4,
    name: 'Frontend',
    color: '#7E22CE',
    description: 'React / UI 관련 작업',
  },
  {
    id: 5,
    name: '백엔드',
    color: '#15803D',
    description: 'Spring Boot API, DB 작업',
  },
  { id: 6, name: '문서화', color: '#FDE047', description: '문서 작성 및 정리' },
  {
    id: 7,
    name: 'Refactor',
    color: '#A5B4FC',
    description: '구조 개선, 기능 변화 없음',
  },
  {
    id: 8,
    name: '디자인',
    color: '#86EFAC',
    description: 'UI/UX 시안 및 스타일 조정',
  },
];
