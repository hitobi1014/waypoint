export interface Label {
  id: number;
  name: string;
  color: string; // hex 코드 ('#RRGGBB')
  description: string | null; // 라벨 설명 (선택 사항)
}

export interface LabelRequest {
  name: string;
  color: string;
  description: string | null;
}
