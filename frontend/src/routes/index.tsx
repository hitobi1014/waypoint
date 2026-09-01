import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { Dashboard } from '@/features/dashboard/pages/Dashboard'
import { ProjectList } from '@/features/project/pages/ProjectList'
import { ProjectDetail } from '@/features/project/pages/ProjectDetail'
import { TicketList } from '@/features/ticket/pages/TicketList'
import { Calendar } from '@/features/calendar/pages/Calendar'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Dashboard />,
      },
      {
        path: 'projects',
        element: <ProjectList />,
      },
      {
        path: 'projects/:id',
        element: <ProjectDetail />,
      },
      {
        path: 'tickets',
        element: <TicketList />,
      },
      {
        path: 'calendar',
        element: <Calendar />,
      },
    ],
  },
])
