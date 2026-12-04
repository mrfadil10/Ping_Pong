import React, { useState, useEffect } from "react";
import api from "../api";
import { useData } from '../DatasContext';
import "../style/User.css";

function User({ friendprofile }) {
    const { user, sendJsonMessage } = useData();
    const [friendreqstate, setFriendReqState] = useState('Default');

    const handlefriendrequest = () => {
        if (!user?.username || !friendprofile?.username) return;
        setFriendReqState('Pending');
        sendJsonMessage({
            message: "send a friend request",
            sender: user.username,
            receiver: friendprofile.username,
            typeofmsg: "friend_request",
        });
    };

    useEffect(() => {
        if (!friendprofile?.username) return;
        let cancelled = false;
        api.get(`https://${window.location.hostname}/api/friendreq_state/${encodeURIComponent(friendprofile.username)}/`)
            .then((res) => {
                if (!cancelled) setFriendReqState(res.data?.FriendReqState || 'Default');
            })
            .catch((err) => {
                console.error(err);
            });
        return () => {
            cancelled = true;
        };
    }, [friendprofile?.username]);

    let onlineUsers = [];
    try {
        onlineUsers = JSON.parse(localStorage.getItem("online_users") || "[]") || [];
    } catch {
        onlineUsers = [];
    }
    const isOnline = Boolean(friendprofile?.is_online || onlineUsers.includes(friendprofile?.username));
    const percentValue = Math.min(100, Math.max(0, Number(friendprofile?.percent) || 0));
    const rawImg = friendprofile?.profile_image;
    const avatarSrc = rawImg
        ? (rawImg.startsWith("http") ? rawImg : `${rawImg.startsWith("/") ? "" : "/media/"}${rawImg}`)
        : "/media/profile_images/default_profile_image.jpg";

    return (
        <div className="users_all">
            <div className="profil">
                <div className="block_img">
                    <img src={avatarSrc} alt={friendprofile?.username || "Profile"} className="image" />
                    <div className="on">
                        <div className={isOnline ? 'online' : 'offline'}></div>
                        <p>{isOnline ? "Online" : "Offline"}</p>
                    </div>
                </div>
                <div className="block_user">
                    <h1 className="username">{friendprofile?.username}</h1>
                    {friendprofile?.username === user?.username ? (
                        <h4 className="mine">Mine</h4>
                    ) : (
                        <>
                            {friendreqstate === 'Default' && (
                                <button className="add" onClick={handlefriendrequest}>Request</button>
                            )}
                            {friendreqstate === 'Pending' && (
                                <h4 className="pending">Pending...</h4>
                            )}
                            {friendreqstate === 'Accepted' && (
                                <h4 className="pending">Friends</h4>
                            )}
                        </>
                    )}
                    <p className="level">Level {friendprofile?.level ?? 0}</p>
                    <div className="percent-container">
                        <div className="percent-fill" style={{ width: `${percentValue}%` }}></div>
                        <p className="percent-text">{percentValue}%</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
export default User;