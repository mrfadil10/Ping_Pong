
import React, { useEffect, useMemo } from 'react';
import Friendreq from './friendreq';
import { useData } from '../../../DatasContext';

function LoadFriendreq() {
    const { Notifs, setNotifications, FriendReq, setFriendReq, loadNotifications } = useData();

    useEffect(() => {
        if (loadNotifications) {
            loadNotifications();
        }
    }, []);

    const requests = useMemo(() => {
        const combined = [...(Array.isArray(Notifs) ? Notifs : [])];
        if (FriendReq?.senderName) {
            combined.unshift(FriendReq);
        }
        const seen = new Set();
        return combined.filter((item) => {
            const name = item?.username || item?.senderName;
            if (!name || seen.has(name)) return false;
            seen.add(name);
            return true;
        });
    }, [Notifs, FriendReq]);

    const handleHandled = (username) => {
        if (setNotifications) {
            setNotifications((prev) => prev.filter((item) => (item?.username || item?.senderName) !== username));
        }
        if (setFriendReq && FriendReq?.senderName === username) {
            setFriendReq(null);
        }
    };

    return (
        <div className="notifications-cont">
            {requests.length > 0 ? (
                requests.map((requester) => {
                    const name = requester.username || requester.senderName;
                    return (
                        <Friendreq
                            key={name}
                            requester={requester}
                            onHandled={handleHandled}
                        />
                    );
                })
            ) : (
                <div className="notif-empty">No pending friend requests</div>
            )}
        </div>
    );
}

export default LoadFriendreq;