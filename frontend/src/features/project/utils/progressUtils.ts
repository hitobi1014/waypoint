// Progress bar 색상 상수 (진행률 기준)
const PROGRESS_COLORS = {
  LOW: 'bg-tone-slate-solid', // 0-30%
  MEDIUM: 'bg-tone-navy-solid', // 30-70%
  HIGH: 'bg-tone-olive-solid', // 70-100%
} as const;

const getProgressColor = (progress: number): string => {
  if (progress < 30) return PROGRESS_COLORS.LOW;
  if (progress < 70) return PROGRESS_COLORS.MEDIUM;
  return PROGRESS_COLORS.HIGH;
};

export { getProgressColor };
