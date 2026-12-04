import React, { useEffect, useState, useMemo } from 'react';
import api from "../../../api";
import { toast } from 'react-toastify';
import MsgCards from '../msgCard/mgsCards';
import "./allfriends.css";

const AllFriends = ({ selectUser, searchQuery = '', currentUsername = '' }) => {
    const [friends, setFriends] = useState([]);
    const [loading, setLoading] = useState(true);
    const [remoteMatch, setRemoteMatch] = useState(null);
    const [searchingRemote, setSearchingRemote] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const fetchUsers = async () => {
            try {
                const response = await api.get(`https://${window.location.hostname}/api/allfriendz/`);
                if (!cancelled) {
                    setFriends(Array.isArray(response.data) ? response.data : []);
                }
            } catch {
                if (!cancelled) toast.error("Error fetching friends list");
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        fetchUsers();
        return () => {
            cancelled = true;
        };
    }, []);

    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filteredFriends = useMemo(() => {
        if (!normalizedQuery) return friends;
        return friends.filter((friend) =>
            friend?.username?.toLowerCase().includes(normalizedQuery)
        );
    }, [friends, normalizedQuery]);

    const hasExactFriendMatch = useMemo(() => {
        if (!normalizedQuery) return true;
        return friends.some((f) => f?.username?.toLowerCase() === normalizedQuery);
    }, [friends, normalizedQuery]);

    useEffect(() => {
        const trimmed = searchQuery.trim();
        if (!trimmed || hasExactFriendMatch || trimmed.toLowerCase() === currentUsername?.toLowerCase()) {
            setRemoteMatch(null);
            setSearchingRemote(false);
            return;
        }

        let cancelled = false;
        setSearchingRemote(true);
        const timer = setTimeout(() => {
            api.get(`https://${window.location.hostname}/api/friend_profile/${encodeURIComponent(trimmed)}/`)
                .then((res) => {
                    if (!cancelled && res.data?.username) {
                        setRemoteMatch(res.data);
                    } else if (!cancelled) {
                        setRemoteMatch(null);
                    }
                })
                .catch(() => {
                    if (!cancelled) setRemoteMatch(null);
                })
                .finally(() => {
                    if (!cancelled) setSearchingRemote(false);
                });
        }, 280);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [searchQuery, hasExactFriendMatch, currentUsername]);

    return (
        <div className="friends_container">
            {loading ? (
                <p className="friends-empty-state">Loading friends...</p>
            ) : (
                <ul>
                    {filteredFriends.map((friend, index) => (
                        <li key={friend.id || friend.username || index} onClick={() => selectUser(friend)}>
                            <MsgCards friend={friend} status={false} />
                        </li>
                    ))}

                    {remoteMatch && (
                        <>
                            <li className="friends-section-label">Direct Lookup</li>
                            <li key={`remote-${remoteMatch.username}`} onClick={() => selectUser(remoteMatch)}>
                                <MsgCards friend={remoteMatch} status={false} />
                            </li>
                        </>
                    )}

                    {filteredFriends.length === 0 && !remoteMatch && (
                        <li className="friends-empty-state">
                            {searchingRemote
                                ? `Searching "${searchQuery.trim()}"...`
                                : (normalizedQuery
                                    ? `No players found matching "${searchQuery.trim()}".`
                                    : "No friends yet.")}
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
};

export default AllFriends;