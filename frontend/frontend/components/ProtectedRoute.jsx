import { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { ACCESS_TOKEN } from "../constants";

function ProtectedRoute({ children, redirect = true }) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem(ACCESS_TOKEN);

  useEffect(() => {
    if (!token) return;
    let active = true;

    const checkUserStatus = async () => {
      try {
        const userStatus = await axios.get(
          `https://${window.location.hostname}/api/user/is_deleted/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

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
