import { Navigate, Outlet } from 'react-router-dom';
import { useMe } from '@/features/auth/api/useAuth.ts';
import { AuthStatusScreen } from '@/features/auth/components/AuthStatusScreen.tsx';

export const RequireAuth = () => {
  const { data: user, isError, failureCount, refetch } = useMe();

  if (user === undefined) {
    return (
      <AuthStatusScreen
        isError={isError}
        isWaking={failureCount > 0}
        onRetry={() => refetch()}
      />
    );
  }
  if (user === null) return <Navigate to="/login" replace />;
  return <Outlet />;
};
