import { ProjectModal } from '@/features/project/components/modal/ProjectModal.tsx';

export default function NewProjectButton() {
  return (
    <>
      <ProjectModal mode="create" />
    </>
  );
}
