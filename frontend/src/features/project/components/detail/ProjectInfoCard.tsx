import { Card, CardContent, CardHeader } from '@/components/ui/card.tsx';
import DateDisplay from '@/features/project/components/DateDisplay.tsx';
import { ArrowRight } from 'lucide-react';
import ProjectProgressBar from '@/features/project/components/ProjectProgressBar.tsx';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';

interface ProjectInfoCardProps {
  description: string | null;
  startDate: string | null;
  dueDate: string | null;
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export const ProjectInfoCard = ({
  description,
  startDate,
  dueDate,
  progress,
  createdAt,
  updatedAt,
}: ProjectInfoCardProps) => {
  return (
    <Card className="flex flex-col gap-2">
      <CardHeader>
        <p className="text-muted-foreground text-xs">설명</p>
        <p className="text-sm">{description}</p>
      </CardHeader>
      {/*날짜*/}
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center gap-x-2">
          <DateDisplay date={startDate} />
          <ArrowRight className="h-4 w-4" />
          <DateDisplay date={dueDate} />
        </div>
        <ProjectProgressBar progress={progress} label={'진행률'} />
        <Separator />
        <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
          <p>생성일시 {format(createdAt, 'yyyy/MM/dd HH:mm')}</p>
          <p>최종수정일시 {format(updatedAt, 'yyyy/MM/dd HH:mm')}</p>
        </div>
      </CardContent>
    </Card>
  );
};
