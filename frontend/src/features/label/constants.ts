// 저장값이 hex이므로 Tailwind 클래스가 아닌 hex 상수로 관리
export const LABEL_COLORS_STRONG = [
  '#B91C1C', // red-700
  '#C2410C', // orange-700
  '#CA8A04', // yellow-600 (700은 갈색에 가까워 600 사용)
  '#4D7C0F', // lime-700
  '#15803D', // green-700
  '#1D4ED8', // blue-700
  '#3730A3', // indigo-800
  '#7E22CE', // purple-700
] as const;

export const LABEL_COLORS_SOFT = [
  '#FCA5A5', // red-300
  '#FDBA74', // orange-300
  '#FDE047', // yellow-300
  '#BEF264', // lime-300
  '#86EFAC', // green-300
  '#93C5FD', // blue-300
  '#A5B4FC', // indigo-300
  '#D8B4FE', // purple-300
] as const;

export const LABEL_PALETTE: readonly string[] = [
  ...LABEL_COLORS_STRONG,
  ...LABEL_COLORS_SOFT,
];

export const DEFAULT_LABEL_COLOR = LABEL_COLORS_STRONG[5];
