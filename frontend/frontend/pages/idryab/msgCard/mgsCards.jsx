import React from 'react';
import './msgCards.css';

function resolveAvatar(path) {
  if (!path) return '/media/profile_images/default_profile_image.jpg';
  if (path.startsWith('http') || path.startsWith('/')) return path;
  return `/media/${path}`;
}

const MsgCards = ({ friend, status }) => {
  let onlineUsers = [];
  try {
    onlineUsers = JSON.parse(localStorage.getItem("online_users") || "[]") || [];
  } catch {
    onlineUsers = [];
  }
  const isOnline = Boolean(status || onlineUsers.includes(friend?.username));

  return (
    <div className="user-cards">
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
        {friend?.mes_count ? <span className='new-msg'>{friend.mes_count}</span> : null}
      </div>
    </div>
  );
};

export default MsgCards;