import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import LoginPage from '@/features/auth/pages/LoginPage.tsx';
import { RequireAuth } from '@/features/auth/components/RequireAuth.tsx';
import DashboardPage from '@/features/dashboard/pages/DashboardPage.tsx';
import { ProjectList } from '@/features/project/pages/ProjectList';
import ProjectDetail from '@/features/project/pages/ProjectDetail';
import ProjectCreatePage from '@/features/project/pages/ProjectCreatePage';
import ProjectEditPage from '@/features/project/pages/ProjectEditPage';
import MyPage from '@/features/my/pages/MyPage';
import ActivityPage from '@/features/my/pages/ActivityPage';
import AchievementsPage from '@/features/achievement/pages/AchievementsPage';
import UpdatesPage from '@/features/update/pages/UpdatesPage.tsx';
import QuestsPage from '@/features/quest/pages/QuestsPage';
import TicketList from '@/features/ticket/pages/TicketList';
import { RememberProjectFilter } from '@/features/ticket/components/RememberProjectFilter.tsx';
import TicketCreatePage from '@/features/ticket/pages/TicketCreatePage';
import TicketDetailPage from '@/features/ticket/pages/TicketDetailPage';
import TicketEditPage from '@/features/ticket/pages/TicketEditPage';
import SubtaskCreatePage from '@/features/ticket/pages/SubtaskCreatePage';
import Calendar from '@/features/calendar/pages/Calendar';
import { LabelsPage } from '@/features/label/pages/LabelsPage';
import MilestonePage from '@/features/milestone/pages/MilestonePage.tsx';
import MilestoneDetailPage from '@/features/milestone/pages/MilestoneDetailPage.tsx';
import MilestoneCreatePage from '@/features/milestone/pages/MilestoneCreatePage.tsx';
import MilestoneEditPage from '@/features/milestone/pages/MilestoneEditPage.tsx';
import ProjectLayout from '@/features/project/pages/ProjectLayout.tsx';
import DocumentsPage from '@/features/document/pages/DocumentsPage.tsx';
import DocumentCreatePage from '@/features/document/pages/DocumentCreatePage.tsx';
import DocumentEditPage from '@/features/document/pages/DocumentEditPage.tsx';
import FeedbackPage from '@/features/feedback/pages/FeedbackPage.tsx';
import CloudPage from '@/features/cloud/pages/CloudPage.tsx';
import TechStacksPage from '@/features/techStack/pages/TechStacksPage.tsx';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    // 아래 화면은 로그인해야 볼 수 있다
    element: <RequireAuth />,
    children: [
      {
        path: '/',
        element: <AppLayout />,
        children: [
          {
            index: true,
            element: <DashboardPage />,
          },
          {
            path: 'projects',
            element: <ProjectList />,
          },
          {
            path: 'projects/new',
            element: <ProjectCreatePage />,
          },
          {
            // 개요 / 문서 / 기술스택 / 의견 탭은 프로젝트 헤더를 함께 쓴다
            path: 'projects/:projectId',
            element: <ProjectLayout />,
            children: [
              { index: true, element: <ProjectDetail /> },
              {
                path: 'documents/:documentId?',
                element: <DocumentsPage />,
              },
              { path: 'tech-stacks', element: <TechStacksPage /> },
              { path: 'feedback', element: <FeedbackPage /> },
            ],
          },
          {
            path: 'projects/:projectId/documents/new',
            element: <DocumentCreatePage />,
          },
          {
            path: 'projects/:projectId/documents/:documentId/edit',
            element: <DocumentEditPage />,
          },
          {
            path: 'projects/:projectId/edit',
            element: <ProjectEditPage />,
          },
          {
            path: 'projects/:projectId/milestones',
            element: <MilestonePage />,
          },
          {
            path: 'projects/:projectId/milestones/:milestoneId',
            element: <MilestoneDetailPage />,
          },
          {
            path: 'projects/:projectId/milestones/new',
            element: <MilestoneCreatePage />,
          },
          {
            path: 'projects/:projectId/milestones/:milestoneId/edit',
            element: <MilestoneEditPage />,
          },
          {
            path: 'my',
            element: <MyPage />,
          },
          {
            path: 'my/activity',
            element: <ActivityPage />,
          },
          {
            path: 'my/updates',
            element: <UpdatesPage />,
          },
          {
            path: 'quests',
            element: <QuestsPage />,
          },
          {
            path: 'achievements',
            element: <AchievementsPage />,
          },
          {
            path: 'tickets',
            element: (
              <RememberProjectFilter>
                <TicketList />
              </RememberProjectFilter>
            ),
          },
          {
            path: 'tickets/new',
            element: <TicketCreatePage />,
          },
          {
            path: 'tickets/:ticketId',
            element: <TicketDetailPage />,
          },
          {
            path: 'tickets/:ticketId/edit',
            element: <TicketEditPage />,
          },
          {
            path: 'tickets/:ticketId/subtasks/new',
            element: <SubtaskCreatePage />,
          },
          {
            path: 'calendar',
            element: <Calendar />,
          },
          {
            path: 'cloud',
            element: <CloudPage />,
          },
          {
            path: 'labels',
            element: <LabelsPage />,
          },
          // 개발 환경 전용 스타일 가이드 (프로덕션 빌드에서는 코드째 제외된다)
          ...(import.meta.env.DEV
            ? [
                {
                  path: 'dev/styleguide',
                  lazy: async () => ({
                    Component: (
                      await import('@/features/dev/pages/StyleGuidePage.tsx')
                    ).default,
                  }),
                },
              ]
            : []),
        ],
      },
    ],
  },
]);
