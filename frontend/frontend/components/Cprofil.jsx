import { useState, useEffect } from "react";
import api from "../api";
import { toast } from 'react-toastify';
import "../style/Cprofil.css";
import Friends from "../components/Friends";
import FriendReq from './friendReq';
import FriendBlock from "./FriendBlock";

import { useData } from '../DatasContext';
import PageSkeleton from "./PageSkeleton";
import Avatar from "./Avatar";

function Cprofil({ profile }) {
    const { setNotifications, loadNotifications } = useData();
    const [allfriends, setAllfriends] = useState([]);
    const [reqfriends, setReqfriends] = useState([]);
    const [blocklist, setBlocklist] = useState([]);
    const [activeTab, setActiveTab] = useState("friends");
    const [loadingTab, setLoadingTab] = useState(false);

    useEffect(() => {
        if (!profile) return;
        let cancelled = false;
        setLoadingTab(true);

        if (activeTab === "friends") {
            api.get(`https://${window.location.hostname}/api/friends/`)
                .then((res) => {
                    if (!cancelled) setAllfriends(Array.isArray(res.data) ? res.data : []);
                })
                .catch(() => {
                    if (!cancelled) toast.error("Error fetching friends list");
                })
                .finally(() => {
                    if (!cancelled) setLoadingTab(false);
                });
        } else if (activeTab === "requests") {
            api.get(`https://${window.location.hostname}/api/loadnotifications/`)
                .then((res) => {
                    if (!cancelled) setReqfriends(Array.isArray(res.data) ? res.data : []);
                })
                .catch((err) => {
                    if (!cancelled) toast.error(err?.response?.data?.detail || "Error fetching friend requests");
                })
                .finally(() => {
                    if (!cancelled) setLoadingTab(false);
                });
        } else if (activeTab === "blocked") {
            api.get(`https://${window.location.hostname}/api/block_list/`)
                .then((res) => {
                    if (!cancelled) setBlocklist(Array.isArray(res.data?.blocked_users) ? res.data.blocked_users : []);
                })
                .catch(() => {
                    if (!cancelled) toast.error("Error fetching blocked users");
                })
                .finally(() => {
                    if (!cancelled) setLoadingTab(false);
                });
        }

        return () => {
            cancelled = true;
        };
        // Refetch only when the tab or the viewed player changes, not on every profile refresh.
    }, [activeTab, profile?.username]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!profile)
        return <PageSkeleton compact />;

    const percentValue = Math.min(100, Math.max(0, Number(profile.percent) || 0));

    const handleFriendRemoved = (friendUsername) => {
        setAllfriends((prev) => prev.filter((f) => f.username !== friendUsername));
    };

    const handleRequestHandled = (friendUsername, accepted) => {
        setReqfriends((prev) => prev.filter((r) => r.username !== friendUsername));
        if (setNotifications) {
            setNotifications((prev) => prev.filter((n) => (n?.username || n?.senderName) !== friendUsername));
        }
        if (accepted && loadNotifications) {
            loadNotifications();
        }
    };

    const handleUnblocked = (friendUsername) => {
        setBlocklist((prev) => prev.filter((name) => name !== friendUsername));
    };

    return (
        <div className="profil_alls">
            <div className="profil">
                <div className="block_img">
                    <Avatar src={profile.profile_image} name={profile.username} className="image" />
                    <div className="on">
                        <div className={profile.is_online ? 'online' : 'offline'}></div>
                        <p>{profile.is_online ? "Online" : "Offline"}</p>
                    </div>
                </div>

                <div className="block_user">
                    <h1 className="username">{profile.username}</h1>
                    <h1 className="level">Level {profile.level ?? 0}</h1>
                    <div className="percent-container">
                        <div className="percent-fill" style={{ width: `${percentValue}%` }}></div>
                        <p className="percent-text">{percentValue}%</p>
                    </div>
                </div>
            </div>

            <div className="options" role="tablist" aria-label="Friends">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "friends"}
                    className={activeTab === "friends" ? "tab-active" : ""}
                    onClick={() => setActiveTab("friends")}
                >
                    Friends
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "requests"}
                    className={activeTab === "requests" ? "tab-active" : ""}
                    onClick={() => setActiveTab("requests")}
                >
                    Requests
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "blocked"}
                    className={activeTab === "blocked" ? "tab-active" : ""}
                    onClick={() => setActiveTab("blocked")}
                >
                    Blocked
                </button>
            </div>

            {activeTab === "friends" && (
                <div className="friendlist">
                    {loadingTab && allfriends.length === 0 ? (
                        <p className="friendlist-empty">Loading friends...</p>
                    ) : allfriends.length > 0 ? (
                        <>
                            {allfriends.map((friend) => (
                                <Friends
                                    key={friend.id || friend.username}
                                    friendusername={friend.username}
                                    onRemoved={handleFriendRemoved}
                                />
                            ))}
                            {allfriends.length < 4 && (
                                <p className="friendlist-hint">Find more players with the search at the top of the page.</p>
                            )}
                        </>
                    ) : (
                        <p className="friendlist-empty">No friends yet. Find players with the search at the top of the page.</p>
                    )}
                </div>
            )}

            {activeTab === "requests" && (
                <div className="friendlist">
                    {loadingTab && reqfriends.length === 0 ? (
                        <p className="friendlist-empty">Loading requests...</p>
                    ) : reqfriends.length > 0 ? (
                        reqfriends.map((req) => (
                            <FriendReq
                                key={req.id || req.username}
                                friendusername={req.username}
                                onHandled={handleRequestHandled}
                            />
                        ))
                    ) : (
                        <p className="friendlist-empty">No pending friend requests.</p>
                    )}
                </div>
            )}

            {activeTab === "blocked" && (
                <div className="friendlist">
                    {loadingTab && blocklist.length === 0 ? (
                        <p className="friendlist-empty">Loading blocked users...</p>
                    ) : blocklist.length > 0 ? (
                        blocklist.map((blockedfr) => (
                            <FriendBlock
                                key={blockedfr}
                                friendusername={blockedfr}
                                onUnblocked={handleUnblocked}
                            />
                        ))
                    ) : (
                        <p className="friendlist-empty">No blocked users.</p>
                    )}
                </div>
            )}
        </div>
    );
}

export default Cprofil;
