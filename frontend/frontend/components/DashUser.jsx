import React from "react";
import "../style/DashUser.css";
import { useData } from '../DatasContext';

function DashUser({ profile: propProfile }) {
    const { user } = useData();
    const activeProfile = propProfile || user;

    if (!activeProfile) {
        return <div>Loading...</div>;
    }

    const rawImg = activeProfile.profile_image;
    const imageUrl = rawImg
        ? (rawImg.startsWith("http") || rawImg.startsWith("/") ? rawImg : `/media/${rawImg}`)
        : "/media/profile_images/default_profile_image.jpg";
    const percentValue = Math.min(100, Math.max(0, Number(activeProfile.percent) || 0));

    return (
        <div className="dashuser_all">
            <div className="profil">
                <div className="block_img">
                    <img src={imageUrl} alt={activeProfile.username || "Profile"} className="image" />
                    <div className="on">
                        <div className={activeProfile.is_online ? 'online' : 'offline'}></div>
                        <p>{activeProfile.is_online ? "Online" : "Offline"}</p>
                    </div>
                </div>
                <div className="block_user">
                    <h1 className="username">{activeProfile.username}</h1>
                    <p className="level">Level {activeProfile.level ?? 0}</p>
                    <p className="percent">{percentValue}%</p>
                </div>
            </div>
        </div>
    );
}

export default DashUser;
