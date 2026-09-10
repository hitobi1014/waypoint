import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Pencil, Trash } from 'lucide-react';
import { useProject } from '@/features/project/api/useProjects.ts';
import DateDisplay from '@/features/project/components/DateDisplay.tsx';
import ProjectProgressBar from '@/features/project/components/ProjectProgressBar.tsx';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import CustomBadge from '@/components/CustomBadge.tsx';
import { TICKET_STATUS_CONFIG } from '@/features/ticket/constants/ticketStatus.ts';
import { cn } from '@/lib/utils.ts';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PROJECT_STATUS_CONFIG } from '@/features/project/constants/projectStatus.ts';
import { Button } from '@/components/ui/button';
import { ProjectModal } from '@/features/project/components/modal/ProjectModal.tsx';
import { DeleteProjectDialog } from '@/features/project/components/modal/DeleteProjectDialog.tsx';

export function ProjectDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading, isError } = useProject(id);

  if (isLoading) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">프로젝트를 불러오는 중...</p>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="p-8">
        <p className="text-destructive">프로젝트를 찾을 수 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <header>
        <button
          onClick={() => navigate('/projects')}
          className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Projects
        </button>
        {/*프로젝트 제목*/}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-foreground text-3xl font-bold">
              {project.name}
            </h1>
            <CustomBadge
              label={PROJECT_STATUS_CONFIG[project.status].label}
              className={cn(
                PROJECT_STATUS_CONFIG[project.status].badgeClassName,
              )}
            />
          </div>
          <div className="flex items-center gap-2">
            <ProjectModal
              mode="edit"
              initialData={project}
              trigger={
                <Button variant="outline">
                  <Pencil />
                  수정
                </Button>
              }
            />
            <DeleteProjectDialog
              projectId={project.id}
              projectName={project.name}
              ticketCount={project.ticketCount}
              milestoneCount={project.milestoneCount}
              trigger={
                <Button variant="destructive">
                  <Trash />
                  삭제
                </Button>
              }
            />
          </div>
        </div>
      </header>
      {project && (
        <main className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-[3fr_2fr]">
          {/*좌측: 프로젝트 설명*/}
          <Card className="flex flex-col gap-2">
            <CardHeader>
              <p className="text-muted-foreground text-xs">설명</p>
              <p className="text-sm">{project.description}</p>
            </CardHeader>
            {/*날짜*/}
            <CardContent className="flex flex-col gap-2">
              <div className="flex items-center gap-x-2">
                <DateDisplay date={project.startDate} />
                <ArrowRight className="h-4 w-4" />
                <DateDisplay date={project.endDate} />
              </div>
              {/*Progress Bar*/}
              <ProjectProgressBar
                progress={project.progress}
                label={'진행률'}
              />
              <Separator />
              <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
                <p>생성일시 {format(project.createdAt, 'yyyy/MM/dd HH:mm')}</p>
                <p>
                  최종수정일시 {format(project.updatedAt, 'yyyy/MM/dd HH:mm')}
                </p>
              </div>
            </CardContent>
          </Card>
          {/*우측: 티켓*/}
          <Card>
            <CardHeader>
              <span className="flex justify-between gap-2">
                <p>티켓 ({project.ticketCount})</p>
                {/*TODO 추후 구현 -> 클릭시 보드 보기로 전환 */}
                <Link
                  to={`/tickets?projectId=${project.id}`}
                  className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2"
                >
                  보드에서 보기
                </Link>
              </span>
            </CardHeader>
            <CardContent>
              {project.tickets.length === 0 ? (
                <p className="text-muted-foreground py-4 text-center text-sm">
                  아직 티켓이 없습니다
                </p>
              ) : (
                <div className="space-y-2">
                  {project.tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1">
                        <div
                          className={cn(
                            'bg-primary h-2 w-2 rounded-full',
                            TICKET_STATUS_CONFIG[ticket.status].dotClassName,
                          )}
                        />
                        <p className="text-sm">{ticket.title}</p>
                      </div>
                      <CustomBadge
                        label={TICKET_STATUS_CONFIG[ticket.status].label}
                        className={cn(
                          TICKET_STATUS_CONFIG[ticket.status].badgeClassName,
                        )}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      )}
    </div>
  );
}
