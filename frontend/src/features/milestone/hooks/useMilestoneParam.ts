import { useParams } from 'react-router-dom';
import { parseId } from '@/utils/parseId.ts';

export const useMilestoneParam = () => {
  const { projectId, milestoneId } = useParams();

  return {
    projectId: parseId(projectId),
    milestoneId: parseId(milestoneId),
  };
};
