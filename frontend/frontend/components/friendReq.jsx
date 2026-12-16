import React, { useState, useEffect } from "react";
import api from "../api";
import { toast } from 'react-toastify';
import "../style/Friends.css";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";

function FriendReq({ friendusername, onHandled }) {
    const [friendprofile, setFriendprofile] = useState(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!friendusername) return;
        let cancelled = false;
        api.get(`https://${window.location.hostname}/api/friend_profile/${encodeURIComponent(friendusername)}/`)
            .then((res) => {
                if (!cancelled) setFriendprofile(res.data);
            })
            .catch(() => {
                if (!cancelled) toast.error("Error fetching friend profile");
            });
        return () => {
            cancelled = true;
        };
    }, [friendusername]);

    const handleAddFriend = () => {
        if (!friendusername || busy) return;
        setBusy(true);
        api.post(`https://${window.location.hostname}/api/add_friend/${encodeURIComponent(friendusername)}/`)
            .then((res) => {
                toast.success(res.data?.success || "Friend added.");
                if (onHandled) onHandled(friendusername, true);
            })
            .catch((err) => {
                toast.error(err?.response?.data?.error || "Error adding friend");
            })
            .finally(() => setBusy(false));
    };

    const handleRejectFriend = () => {
        if (!friendusername || busy) return;
        setBusy(true);
        api.post(`https://${window.location.hostname}/api/reject_friend/${encodeURIComponent(friendusername)}/`)
            .then((res) => {
                toast.info(res.data?.success === "success" ? "Friend request rejected" : (res.data?.success || "Request removed"));
                if (onHandled) onHandled(friendusername, false);
            })
            .catch((err) => {
                toast.error(err?.response?.data?.error || "Error rejecting friend");
            })
            .finally(() => setBusy(false));
    };

    let onlineUsers = [];
    try {
        onlineUsers = JSON.parse(localStorage.getItem("online_users") || "[]") || [];
    } catch {
        onlineUsers = [];
    }
    const isOnline = Boolean(friendprofile?.is_online || onlineUsers.includes(friendusername));
    const displayName = friendprofile?.username || friendusername;
    const rawImg = friendprofile?.profile_image;

    return (
        <div className="friends">
            <div className="users">
                <div className="on">
                    <Avatar src={rawImg} name={displayName} alt={displayName} className="image" style={{ width: "50px", height: "50px" }} />
                    <div className={isOnline ? 'online' : 'offline'}></div>
                </div>
                <h1>
                    <Link to={`/friend_profile/${encodeURIComponent(friendusername)}`} className="fname" style={{ textDecoration: 'none' }}>
                        {displayName}
                    </Link>
                </h1>
            </div>
            <div className="option">
                <button type="button" className="friend-btn is-primary" onClick={handleAddFriend} disabled={busy}>{busy ? "…" : "Accept"}</button>
                <button type="button" className="friend-btn is-danger" onClick={handleRejectFriend} disabled={busy}>Reject</button>
            </div>
        </div>
    );
}

export default FriendReq;