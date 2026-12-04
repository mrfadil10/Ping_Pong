import React from "react";
import "./style/Level.css";

function resolveAvatarUrl(path) {
    if (!path) return "/media/profile_images/default_profile_image.jpg";
    if (path.startsWith("http") || path.startsWith("/")) return path;
    return `/media/${path}`;
}

function Level({ profile }) {
    if (!profile) {
        return null;
    }

    const imageUrl = resolveAvatarUrl(profile.profile_image);
    const percentValue = Math.min(100, Math.max(0, Number(profile.percent) || 0));
    const isOnline = profile.is_online !== false;

    return (
        <div className="dash_level_card">
            <div className="profil">
                <div className="block_img">
                    <img
                        src={imageUrl}
                        alt={profile.username || "Profile"}
                        className="image"
                        onError={(e) => {
                            e.currentTarget.src = "/media/profile_images/default_profile_image.jpg";
                        }}
                    />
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
