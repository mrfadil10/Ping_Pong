import React from 'react';
import './conversation.css';
import { Link } from 'react-router-dom';

function resolveAvatar(path) {
  if (!path) return '/media/profile_images/default_profile_image.jpg';
  if (path.startsWith('http') || path.startsWith('/')) return path;
  return `/media/${path}`;
}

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
        <img
          src={resolveAvatar(friend?.profile_image)}
          alt={friend?.username || "Profile"}
          className="profile-picture"
          onError={(e) => {
            e.currentTarget.src = '/media/profile_images/default_profile_image.jpg';
          }}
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