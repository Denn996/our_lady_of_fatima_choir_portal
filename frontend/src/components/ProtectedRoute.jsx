import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute({ children, requireAdmin = false, requireTeacher = false }) {
  const { isAuthenticated, isAdmin, isTeacher, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 rounded-full border-4 border-[#e7e0d2] border-t-[#c89b3c] animate-spin mx-auto mb-3" />
          <p className="text-sm text-[#0f2544]/70 font-medium">Loading choir portal…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/portal" replace />;
  }

  if (requireTeacher && !isTeacher) {
    return <Navigate to="/portal" replace />;
  }

  return children;
}
