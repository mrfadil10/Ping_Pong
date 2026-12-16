import { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { isSignedIn } from "../auth";

function ProtectedRoute({ children, redirect = true }) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = isSignedIn();

  useEffect(() => {
    if (!token) return;
    let active = true;

    const checkUserStatus = async () => {
      try {
        const userStatus = await api.get(`https://${window.location.hostname}/api/user/is_deleted/`);

        if (!active) return;

        if (userStatus.data.is_deleted) {
          if (location.pathname !== "/RestoreAccount") {
            navigate("/RestoreAccount", { replace: true });
          }
        } else if (location.pathname === "/RestoreAccount") {
          navigate("/", { replace: true });
        }
      } catch {
        // Ignore transient status-check failures so routes stay responsive
      }
    };

    checkUserStatus();
    return () => {
      active = false;
    };
  }, [token, navigate, location.pathname]);

  if (!token) {
    if (!redirect || location.pathname === "/") {
      return null;
    }
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
