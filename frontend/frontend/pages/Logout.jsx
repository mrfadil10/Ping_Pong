import React from "react";
import api from "../api";
import { useNavigate } from "react-router-dom";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "../constants";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function Logout({ icon }) {
    const navigate = useNavigate();

    const handleLogout = async () => {
        const refresh_token = localStorage.getItem(REFRESH_TOKEN);
        try {
            if (refresh_token) {
                await api.post(`https://${window.location.hostname}/api/logout/`, {
                    refresh_token,
                });
            }
            toast.success("Logged out successfully.");
        } catch {
            toast.error("Session closed locally.");
        } finally {
            localStorage.removeItem(ACCESS_TOKEN);
            localStorage.removeItem(REFRESH_TOKEN);
            localStorage.removeItem("user");
            navigate("/");
        }
    };

    if (icon) {
        return (
            <button type="button" className="log-btn" onClick={handleLogout}>
                <span>Logout</span>
                <img src={icon} alt="Logout icon" />
                <ToastContainer />
            </button>
        );
    }

    return (
        <div>
            <h2 onClick={handleLogout}>Logout</h2>
            <ToastContainer />
        </div>
    );
}

export default Logout;
