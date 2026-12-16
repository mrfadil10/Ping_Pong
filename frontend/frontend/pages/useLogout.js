import api from "../api";
import { useNavigate } from "react-router-dom";
import { markSignedOut } from "../auth";
import { toast } from "react-toastify";
import { useData } from "../DatasContext";

/** Signs out on the server, clears local state and goes to the home page. */
export function useLogout() {
    const navigate = useNavigate();
    const { signOutLocally } = useData();
    return async () => {
        try {
            // The server blacklists the refresh cookie and clears both cookies.
            await api.post(`https://${window.location.hostname}/api/logout/`);
            toast.success("Logged out successfully.");
        } catch {
            toast.error("Session closed locally.");
        } finally {
            markSignedOut();
            signOutLocally();
            navigate("/");
        }
    };
}
