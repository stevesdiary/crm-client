import { Navigate, Outlet, useLocation } from 'react-router-dom';

/** Signed-out visitors go to the sign-in page and come back to where they were headed afterwards. */
const ProtectedRoute: React.FC = () => {
  const token = localStorage.getItem('token');
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
};

export default ProtectedRoute;
