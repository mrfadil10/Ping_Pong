import React from 'react';
import './msgCards.css';
import Avatar from "../../../components/Avatar";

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
        {friend?.mes_count ? <span className='new-msg'>{friend.mes_count}</span> : null}
      </div>
    </div>
  );
};

export default MsgCards;