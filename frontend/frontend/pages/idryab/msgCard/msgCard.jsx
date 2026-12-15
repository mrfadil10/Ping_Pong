import React from 'react';
import './msgCard.css';
import Avatar from "../../../components/Avatar";

const MsgCard = ({ friend, status, selectuser, isActive }) => {
  let onlineUsers = [];
  try {
    onlineUsers = JSON.parse(localStorage.getItem("online_users") || "[]") || [];
  } catch {
    onlineUsers = [];
  }
  const isOnline = Boolean(status || onlineUsers.includes(friend?.username));
  const active = typeof isActive === 'boolean'
    ? isActive
    : Boolean(selectuser?.username && selectuser.username === friend?.username);

  return (
    <div className={`user-card${active ? ' active-chat' : ''}`}>
      <div className="ppc">
        <Avatar
          src={friend?.profile_image}
          name={friend?.username}
          alt={friend?.username || "Profile"}
          className="prfpicture"
        />
        <div className={`status-indicator ${isOnline ? 'online' : 'offline'}`}></div>
      </div>

      <div className="user-info">
        <h5 className="user-name">{friend?.username}</h5>
        <span className={`user-status-label ${friend?.is_blocked ? 'blocked-txt' : (isOnline ? 'online-txt' : 'offline-txt')}`}>
          {friend?.is_blocked ? 'Blocked' : (isOnline ? 'Online' : 'Offline')}
        </span>
      </div>
    </div>
  );
};

export default MsgCard;