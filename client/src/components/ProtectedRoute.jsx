import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { Loader2 } from 'lucide-react';

export function OrgProtectedRoute({ children }) {
  const { org, loadingOrg } = useAuthStore();
  const location = useLocation();

  if (loadingOrg) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!org) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export function AdminProtectedRoute({ children }) {
  const { admin, loadingAdmin } = useAuthStore();

  if (loadingAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}