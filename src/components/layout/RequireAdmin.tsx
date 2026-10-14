import { Navigate, Outlet, useLocation } from 'react-router';
import { useAdmin } from '../../hooks/useAdmin';

export function RequireAdmin() {
  const { isAdmin } = useAdmin();
  const location = useLocation();

  if (!isAdmin) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}
