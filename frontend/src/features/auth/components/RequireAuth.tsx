import { Navigate, Outlet } from 'react-router-dom';
import { useMe } from '@/features/auth/api/useAuth.ts';
import { AuthStatusScreen } from '@/features/auth/components/AuthStatusScreen.tsx';

export const RequireAuth = () => {
  const { data: user, isError, refetch } = useMe();

  if (user === undefined) {
    return <AuthStatusScreen isError={isError} onRetry={() => refetch()} />;
  }
  if (user === null) return <Navigate to="/login" replace />;
  return <Outlet />;
};
