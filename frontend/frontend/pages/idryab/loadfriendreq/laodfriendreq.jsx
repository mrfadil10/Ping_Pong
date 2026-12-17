
import { useEffect } from 'react';
import Friendreq from './friendreq';
import { useData } from '../../../DatasContext';

import { useFriendRequests } from './useFriendRequests';

function LoadFriendreq({ className = "" }) {
    const { setNotifications, FriendReq, setFriendReq, loadNotifications } = useData();
    const requests = useFriendRequests();

    useEffect(() => {
        if (loadNotifications) {
            loadNotifications();
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps -- load once when the panel opens

    const handleHandled = (username) => {
        if (setNotifications) {
            setNotifications((prev) => prev.filter((item) => (item?.username || item?.senderName) !== username));
        }
        if (setFriendReq && FriendReq?.senderName === username) {
            setFriendReq(null);
        }
    };

    return (
        <div className={`notifications-cont ${className}`}>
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