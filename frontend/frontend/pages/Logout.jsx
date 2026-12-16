import React from "react";
import api from "../api";
import { useNavigate } from "react-router-dom";
import { markSignedOut } from "../auth";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function Logout({ icon }) {
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            // The server blacklists the refresh cookie and clears both cookies.
            await api.post(`https://${window.location.hostname}/api/logout/`);
            toast.success("Logged out successfully.");
        } catch {
            toast.error("Session closed locally.");
        } finally {
            markSignedOut();
            navigate("/");
        }
    };

    if (icon) {
        return (
            <button type="button" className="log-btn" onClick={handleLogout}>
                <span>Logout</span>
                <img src={icon} alt="Logout icon" />
            </button>
        );
    }

    return (
        <div>
            <h2 onClick={handleLogout}>Logout</h2>
        </div>
    );
}

export default Logout;
