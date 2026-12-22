import type { ProjectTechStackRow, TechCategory } from '../../db/schema/index.js';

export interface TechStackResponse {
  id: number;
  projectId: number;
  category: TechCategory;
  name: string;
  version: string | null;
  description: string | null;
}

export const toTechStackResponse = (row: ProjectTechStackRow): TechStackResponse => ({
  id: row.id,
  projectId: row.projectId,
  category: row.category,
  name: row.name,
  version: row.version,
  description: row.description,
});

export interface TechStackSuggestionResponse {
  name: string;
  category: TechCategory;
}
