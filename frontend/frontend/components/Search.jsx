import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "../style/Search.css";
import notif from "../assets/notif.png";
import LoadFriendreq from "../pages/idryab/loadfriendreq/laodfriendreq";

function Search() {
    const [searchUsername, setSearchUsername] = useState("");
    const [open, setOpen] = useState(false);
    const searchRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (!open) return;
        const handleOutsideClick = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setOpen(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    const handleSearch = () => {
        const target = searchUsername.trim();
        if (target !== "") {
            navigate(`/friend_profile/${encodeURIComponent(target)}`);
            setSearchUsername("");
        }
    };

    const handleKeyDown = (event) => {
        if (event.key === "Enter") {
            handleSearch();
        }
    };

    return (
        <div className="search" ref={searchRef}>
            {open && <LoadFriendreq onClose={() => setOpen(false)} />}
            <input
                type="text"
                value={searchUsername}
                onChange={(e) => setSearchUsername(e.target.value)}
                placeholder="Search player..."
                onKeyDown={handleKeyDown}
            />
            <button
                type="button"
                className={`notif_full${open ? " active" : ""}`}
                onClick={() => setOpen((prev) => !prev)}
                aria-label="Toggle friend requests"
                aria-expanded={open}
            >
                <img src={notif} alt="Notifications" className="notif" />
            </button>
        </div>
    );
}

export default Search;
