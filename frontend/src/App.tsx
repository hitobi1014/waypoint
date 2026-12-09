import './App.css';
import { router } from '@/routes';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PwaUpdatePrompt } from '@/components/pwa/PwaUpdatePrompt.tsx';
import { Toaster } from '@/components/ui/toast.tsx';
import { setUnauthorizedHandler } from '@/lib/authInterceptor.ts';
import { clearSession } from '@/features/auth/api/session.ts';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5, // 5분
    },
  },
});

setUnauthorizedHandler(() => clearSession(queryClient));

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster timeout={3000} />
      <PwaUpdatePrompt />
    </QueryClientProvider>
  );
}

export default App;
