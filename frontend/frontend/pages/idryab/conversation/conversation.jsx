import React from 'react';
import './conversation.css';
import { Link } from 'react-router-dom';
import Avatar from "../../../components/Avatar";

const Conversation = ({ friend, status }) => {
  let onlineUsers = [];
  try {
    onlineUsers = JSON.parse(localStorage.getItem("online_users") || "[]") || [];
  } catch {
    onlineUsers = [];
  }
  const isOnline = Boolean(status || onlineUsers.includes(friend?.username));

  return (
    <div className="conv-card">
      <div className="profile-picture-container">
        <Avatar
          src={friend?.profile_image}
          name={friend?.username}
          alt={friend?.username || "Profile"}
          className="profile-picture"
        />
        <span className={`conv-status-dot ${isOnline ? 'online' : 'offline'}`} />
      </div>
      <div className="conv-info">
        <Link to={`/friend_profile/${encodeURIComponent(friend?.username || '')}`} className="username" style={{ textDecoration: 'none' }}>
          {friend?.username}
        </Link>
        {friend?.is_blocked ? (
          <span className="conv-status-blocked">Blocked</span>
        ) : (
          <span className={isOnline ? 'conv-status-online' : 'conv-status-offline'}>
            {isOnline ? 'Online' : 'Offline'}
          </span>
        )}
      </div>
    </div>
  );
};

export default Conversation;