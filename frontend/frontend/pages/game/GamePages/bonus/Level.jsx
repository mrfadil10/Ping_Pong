import React from "react";
import "./style/Level.css";
import { useData } from "../../../../DatasContext";
import Avatar from "../../../../components/Avatar";

function Level({ profile, isSelf: isSelfProp = false }) {
    const { user: currentUser } = useData();
    if (!profile) {
        return null;
    }

    const percentValue = Math.min(100, Math.max(0, Number(profile.percent) || 0));
    // Presence comes from the chat socket's online list; the DB is_online flag is never updated.
    let onlineUsers = [];
    try { onlineUsers = JSON.parse(localStorage.getItem("online_users") || "[]") || []; } catch { onlineUsers = []; }
    const isSelf = isSelfProp || Boolean(currentUser?.username && currentUser.username === profile.username);
    const isOnline = isSelf || onlineUsers.includes(profile.username);

    return (
        <div className="dash_level_card">
            <div className="profil">
                <div className="block_img">
                    <Avatar src={profile.profile_image} name={profile.username} className="image" />
                    <div className="on">
                        <div className={isOnline ? 'online' : 'offline'}></div>
                        <p>{isOnline ? "Online" : "Offline"}</p>
                    </div>
                </div>
                <div className="block_user">
                    <h1 className="username">{profile.username}</h1>
                    <p className="level">Level {profile.level ?? 0}</p>
                    <div className="percent-container">
                        <div className="percent-fill" style={{ width: `${percentValue}%` }}></div>
                        <p className="percent-text">{percentValue}%</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Level;
