import React, { useState } from "react";
import api from "../../../api";
import { toast } from 'react-toastify';
import "./friendreq.css";
import accept from "../../../assets/accept.png";
import close from "../../../assets/close.png";

function Friendreq({ requester, onHandled }) {
    const [pending, setPending] = useState(false);
    const username = requester?.username || requester?.senderName;

    if (!username) {
        return null;
    }

    const handleAddFriend = () => {
        if (pending) return;
        setPending(true);
        api.post(`https://${window.location.hostname}/api/add_friend/${encodeURIComponent(username)}/`)
            .then((res) => {
                toast.success(res.data?.success || "Friend added.");
                if (onHandled) onHandled(username);
            })
            .catch((err) => {
                toast.error(err?.response?.data?.error || "Error adding friend");
            })
            .finally(() => setPending(false));
    };

    const handleRejectFriend = () => {
        if (pending) return;
        setPending(true);
        api.post(`https://${window.location.hostname}/api/reject_friend/${encodeURIComponent(username)}/`)
            .then((res) => {
                toast.info(res.data?.success === "success" ? "Friend request rejected" : (res.data?.success || "Request dismissed"));
                if (onHandled) onHandled(username);
            })
            .catch((err) => {
                toast.error(err?.response?.data?.error || "Error rejecting friend request");
            })
            .finally(() => setPending(false));
    };

    return (
        <div className="notif-card">
            <div><i>@{username}</i> sent you a friend request!</div>
            <div className="image">
                <img
                    src={close}
                    alt="Reject"
                    style={{ width: "30px", height: "30px" }}
                    onClick={handleRejectFriend}
                />
                <img
                    src={accept}
                    alt="Accept"
                    style={{ width: "30px", height: "30px" }}
                    onClick={handleAddFriend}
                />
            </div>
        </div>
    );
}

export default Friendreq;