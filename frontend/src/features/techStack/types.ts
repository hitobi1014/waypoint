import type { TechCategory } from '@/features/techStack/constants/techCategory.ts';

export interface TechStack {
  id: number;
  projectId: number;
  category: TechCategory;
  name: string;
  version: string | null;
  description: string | null;
}

export type CreateTechStackRequest = Omit<TechStack, 'id'>;

// 전체 교체: version, description 을 null 로 보내면 값이 지워진다
export type UpdateTechStackRequest = Omit<CreateTechStackRequest, 'projectId'>;

export interface TechStackSuggestion {
  name: string;
  category: TechCategory;
}
