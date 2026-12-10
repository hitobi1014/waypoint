import {
  TECH_CATEGORIES,
  type TechCategory,
} from '@/features/techStack/constants/techCategory.ts';
import type { TechStack } from '@/features/techStack/types.ts';

export interface TechStackGroup {
  category: TechCategory;
  items: TechStack[];
}

/** 항목이 있는 분류만 돌려준다. 분류 안의 순서는 서버가 준 그대로 */
export const groupByCategory = (stacks: TechStack[]): TechStackGroup[] =>
  TECH_CATEGORIES.map((category) => ({
    category,
    items: stacks.filter((stack) => stack.category === category),
  })).filter((group) => group.items.length > 0);
