import React from "react";
import { useLogout } from "./useLogout";
import "react-toastify/dist/ReactToastify.css";

function Logout({ icon }) {
    const handleLogout = useLogout();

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
