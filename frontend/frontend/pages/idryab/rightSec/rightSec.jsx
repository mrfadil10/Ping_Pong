import { useEffect, useState, useRef, useMemo } from 'react';
import Conversation from '../conversation/conversation';
import MsgBubble from '../msgbubble/msgbubble';
import RightBubble from '../msgbubble/rightBubble';
import "../usersList/userslist.css";
import { Link, useNavigate } from 'react-router-dom';

import api from "../../../api";
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFile, faPaperPlane, faEllipsis, faGamepad, faUser, faLock } from '@fortawesome/free-solid-svg-icons';

import { useData } from '../../../DatasContext';

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function formatDayLabel(timestamp) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const RightSec = ({ messages, selecteduser, setPage, page, onBlockChange }) => {
  const { sendJsonMessage, user: contextUser } = useData();
  const userobj = contextUser || getStoredUser();
  const [msg, setMsg] = useState('');
  const [blockedMutual, setBlockedMutual] = useState(false);
  const [blockingBusy, setBlockingBusy] = useState(false);
  const blockedByMe = Boolean(selecteduser?.is_blocked);
  const isLocked = blockedByMe || blockedMutual;

  const getMessage = (event) => {
    setMsg(event.target.value);
  };

  useEffect(() => {
    if (!userobj?.username || !selecteduser?.username) {
      setBlockedMutual(false);
      return;
    }
    let cancelled = false;
    api.get(
      `https://${window.location.hostname}/api/check_block/${encodeURIComponent(userobj.username)}/${encodeURIComponent(selecteduser.username)}/`
    )
      .then((res) => {
        if (!cancelled) {
          setBlockedMutual(res.data?.status === "Blocked");
        }
      })
      .catch(() => {
        if (!cancelled) setBlockedMutual(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userobj?.username, selecteduser?.username, blockedByMe]);

  const sendCurrentMessage = () => {
    if (!selecteduser || isLocked || !userobj?.username || msg.trim() === '') return;
    sendJsonMessage({
      message: msg,
      sender: userobj.username,
      receiver: selecteduser.username,
      typeofmsg: "message",
    });
    setMsg('');
  };

  const getkeyDown = (event) => {
    if (event.key === "Enter") {
      sendCurrentMessage();
    }
  };

  const chatAreaRef = useRef(null);
  const scrollToBottom = () => {
    if (chatAreaRef.current) {
      chatAreaRef.current.scrollTop = chatAreaRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    if (page <= 2) {
      scrollToBottom();
    }
    // Only new messages scroll down; loading older pages (page > 2) keeps the reader's place.
  }, [messages]); // eslint-disable-line react-hooks/exhaustive-deps

  const [open, setOpen] = useState(false);
  let menuRef = useRef(null);

  useEffect(() => {
    let handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
    };
  }, []);

  const handlescrolltop = (e) => {
    if (e.target.scrollTop === 0) {
      e.target.scrollTop = 25;
      setPage((prevPage) => prevPage + 1);
    }
  };

  const handleBlockFriend = () => {
    if (!selecteduser?.username || blockingBusy) return;
    setBlockingBusy(true);
    api.post(`https://${window.location.hostname}/api/block_friend/${encodeURIComponent(selecteduser.username)}/`)
      .then((res) => {
        if (onBlockChange) onBlockChange(selecteduser.username, true);
        setBlockedMutual(true);
        setOpen(false);
        toast.info(res.data?.success || `${selecteduser.username} blocked.`);
      })
      .catch((err) => {
        toast.error(err?.response?.data?.error || "Error blocking user");
      })
      .finally(() => setBlockingBusy(false));
  };

  const handleUnBlockFriend = () => {
    if (!selecteduser?.username || blockingBusy) return;
    setBlockingBusy(true);
    api.post(`https://${window.location.hostname}/api/unblock_friend/${encodeURIComponent(selecteduser.username)}/`)
      .then((res) => {
        if (onBlockChange) onBlockChange(selecteduser.username, false);
        setBlockedMutual(false);
        setOpen(false);
        toast.success(res.data?.success || `${selecteduser.username} unblocked.`);
      })
      .catch((err) => {
        toast.error(err?.response?.data?.error || "Error unblocking user");
      })
      .finally(() => setBlockingBusy(false));
  };

  const navigate = useNavigate();
  const inviteToGame = () => {
    if (!selecteduser?.username || !userobj?.username || isLocked) return;
    sendJsonMessage({
      message: "let's play, homie!",
      sender: userobj.username,
      receiver: selecteduser.username,
      typeofmsg: "invite_to_game",
    });
    navigate('/randomlyGame', { state: { sender: userobj.username, receiver: selecteduser.username } });
  };

  const threadMessages = useMemo(() => {
    if (!userobj?.username || !selecteduser?.username) return [];
    return (messages || []).filter((data) => {
      const isIncoming = data.senderName !== userobj.username && selecteduser.username === data.senderName;
      const isOutgoing = data.senderName === userobj.username && selecteduser.username !== data.senderName;
      return isIncoming || isOutgoing;
    });
  }, [messages, selecteduser?.username, userobj?.username]);

  return (
    <>
      <div className='convo-header'>
        <div className='first-empty'>
          <Conversation className='convo-user' friend={{ ...selecteduser, is_blocked: isLocked }} status={false} />
          <div className='convo-actions'>
            <button
              type="button"
              className="convo-action-btn duel"
              onClick={inviteToGame}
              disabled={isLocked}
              title={isLocked ? "Unblock to invite to Pong" : "Invite to Pong match"}
            >
              <FontAwesomeIcon icon={faGamepad} />
              <span>Duel</span>
            </button>
            <Link
              to={`/friend_profile/${encodeURIComponent(selecteduser.username)}`}
              className="convo-action-btn profile-link"
              title="View player profile"
            >
              <FontAwesomeIcon icon={faUser} />
              <span>Profile</span>
            </Link>
            <FontAwesomeIcon onClick={() => setOpen((prev) => !prev)} className='convo-menu' icon={faEllipsis} />
          </div>
        </div>

        {open ? (
          <div className='dropdown' ref={menuRef}>
            {blockedByMe ? (
              <button type="button" onClick={handleUnBlockFriend} disabled={blockingBusy}>
                {blockingBusy ? "Updating..." : "Unblock"}
              </button>
            ) : (
              <button type="button" onClick={handleBlockFriend} disabled={blockingBusy}>
                {blockingBusy ? "Updating..." : "Block"}
              </button>
            )}
            {!isLocked && (
              <button type="button" onClick={() => { inviteToGame(); setOpen(false); }}>
                Invite to Pong
              </button>
            )}
          </div>
        ) : null}
      </div>

      <div ref={chatAreaRef} className="chat-area" onScroll={(e) => handlescrolltop(e)}>
        {threadMessages.map((data, index) => {
          const prev = index > 0 ? threadMessages[index - 1] : null;
          const dayLabel = formatDayLabel(data.timestamp);
          const prevDayLabel = prev ? formatDayLabel(prev.timestamp) : null;
          const showDayDivider = Boolean(dayLabel && dayLabel !== prevDayLabel);
          const compact = Boolean(!showDayDivider && prev && prev.senderName === data.senderName);
          const isIncoming = data.senderName !== userobj.username && selecteduser.username === data.senderName;

          return (
            <div id="messages_area" key={data.id || index} className='received-messages-area'>
              {showDayDivider && (
                <div className="chat-date-divider">
                  <span>{dayLabel}</span>
                </div>
              )}
              {isIncoming ? (
                <MsgBubble
                  profilePicture={selecteduser.profile_image}
                  name={selecteduser.username}
                  messages={data}
                  compact={compact}
                />
              ) : (
                <RightBubble messages={data} compact={compact} />
              )}
            </div>
          );
        })}
      </div>

      {isLocked ? (
        <div className="send-area send-area-locked">
          <div className="locked-msg">
            <FontAwesomeIcon icon={faLock} className="lock-icon" />
            <span>
              {blockedByMe
                ? `You blocked @${selecteduser.username}. Channel locked.`
                : `Messaging is restricted on this channel.`}
            </span>
          </div>
          {blockedByMe && (
            <button
              type="button"
              className="unblock-inline-btn"
              onClick={handleUnBlockFriend}
              disabled={blockingBusy}
            >
              {blockingBusy ? "..." : "Unblock"}
            </button>
          )}
        </div>
      ) : (
        <div className="send-area">
          <button type="button" aria-label="Attachment">
            <FontAwesomeIcon icon={faFile} className="file-icon" />
          </button>
          <input
            type='text'
            placeholder='Transmit message...'
            value={msg}
            onChange={getMessage}
            onKeyDown={getkeyDown}
          />
          <button type="button" className="send-btn" onClick={sendCurrentMessage} aria-label="Send message">
            <FontAwesomeIcon icon={faPaperPlane} className="send-icon" />
          </button>
        </div>
      )}
    </>
  );
};

export default RightSec;