import React from 'react';
import './RightBubble.css';

function formatMessageTime(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

const RightBubble = ({ messages, compact = false }) => {
  const msgtime = formatMessageTime(messages?.timestamp);
  if (!messages || !messages.content) return null;

  return (
    <div className={`right-bubble${compact ? ' compact' : ''}`}>
      <div className='right-body'>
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

export default RightBubble;