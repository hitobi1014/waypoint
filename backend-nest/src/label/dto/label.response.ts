import type { LabelRow } from '../../db/schema/index.js';

export interface LabelResponse {
  id: number;
  name: string;
  color: string;
  description: string | null;
}

export const toLabelResponse = (label: LabelRow): LabelResponse => ({
  id: label.id,
  name: label.name,
  color: label.color,
  description: label.description,
});

/** 티켓 응답에 붙는 라벨 순서: 이름순 (UTF-16 코드 유닛 기준, 기존 서버의 `sortedBy { name }` 과 같다) */
export const sortLabelsByName = <T extends { name: string }>(labels: readonly T[]): T[] =>
  [...labels].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
