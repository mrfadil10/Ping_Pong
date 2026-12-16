import React, { useState, useEffect } from "react";
import api from "../api";
import { useNavigate, Link } from "react-router-dom";
import { toast } from 'react-toastify';
import "../style/Friends.css";
import { useData } from '../DatasContext';
import Avatar from "./Avatar";

function Friends({ friendusername, onRemoved }) {
    const [friendprofile, setFriendprofile] = useState(null);
    const [busy, setBusy] = useState(false);
    const { user, sendJsonMessage } = useData();
    const navigate = useNavigate();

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

    const handleRemoveFriend = () => {
        if (!friendusername || busy) return;
        setBusy(true);
        api.post(`https://${window.location.hostname}/api/remove_friend/${encodeURIComponent(friendusername)}/`)
            .then((res) => {
                toast.success(res.data?.success || "Friend removed.");
                if (onRemoved) onRemoved(friendusername);
            })
            .catch((err) => {
                toast.error(err?.response?.data?.error || "Error removing friend");
            })
            .finally(() => setBusy(false));
    };

    const inviteToGame = () => {
        if (!user?.username) return;
        sendJsonMessage({
            message: "let's play, homie!",
            sender: user.username,
            receiver: friendusername,
            typeofmsg: "invite_to_game",
        });
        navigate('/randomlyGame', { state: { sender: user.username, receiver: friendusername } });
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
                <button type="button" className="friend-btn is-primary" onClick={inviteToGame}>Invite</button>
                <button type="button" className="friend-btn is-danger" onClick={handleRemoveFriend} disabled={busy}>
                    {busy ? "Removing…" : "Remove"}
                </button>
            </div>
        </div>
    );
}

export default Friends;