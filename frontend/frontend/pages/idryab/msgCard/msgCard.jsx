import React from 'react';
import './msgCard.css';

function resolveAvatar(path) {
  if (!path) return '/media/profile_images/default_profile_image.jpg';
  if (path.startsWith('http') || path.startsWith('/')) return path;
  return `/media/${path}`;
}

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
        <img
          src={resolveAvatar(friend?.profile_image)}
          alt={friend?.username || "Profile"}
          className="prfpicture"
          onError={(e) => {
            e.currentTarget.src = '/media/profile_images/default_profile_image.jpg';
          }}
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