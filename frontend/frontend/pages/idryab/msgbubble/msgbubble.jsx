import React from 'react';
import './MsgBubble.css';
import Avatar from "../../../components/Avatar";

function formatMessageTime(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

const MsgBubble = ({ profilePicture, name, messages, compact = false }) => {
  const msgtime = formatMessageTime(messages?.timestamp);
  if (!messages) return null;

  return (
    <div className={`msg-bubble${compact ? ' compact' : ''}`}>
      {compact ? (
        <div className="senderIconSpacer" aria-hidden="true" />
      ) : (
        <Avatar
          src={profilePicture}
          name={name}
          alt="Sender avatar"
          className="senderIcon"
        />
      )}
      <div className='msg-body'>
        <p>{messages.content}</p>
        {messages.is_blocked ? (
          <span className='blocked-convo'>blocked conversation!</span>
        ) : (
          <span>{msgtime}</span>
        )}
      </div>
    </div>
  );
};

export default MsgBubble;