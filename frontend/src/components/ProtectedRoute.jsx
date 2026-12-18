import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="screen-loader">Loading PeoplePilot AI…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles?.length && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'employee' ? '/employee-hub' : '/'} replace />;
  }
  return children;
}
