import { Navigate, useLocation } from "react-router-dom";
import Loader from "../components/common/Loader.jsx";
import useAuth from "../hooks/useAuth.js";

function ProtectedRoute({ children, requiredRole }) {
  const location = useLocation();
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <Loader fullPage label="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from }} replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
