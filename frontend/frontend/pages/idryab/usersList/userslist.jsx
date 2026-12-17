import { useEffect, useState, useRef, useMemo } from 'react';
import MsgCard from '../msgCard/msgCard';
import SearchBar from '../searchbar/seachBar';
import Header from '../chat/header'
import RightSec from '../rightSec/rightSec'
import "./userslist.css"
import api from "../../../api";
import { toast } from 'react-toastify';
import AllFriends from '../allfriends/allfriends';
import { useData } from '../../../DatasContext';
import chats from "../../../assets/chats.svg"

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const Users = () => {
  const { datas, setDatas, user: contextUser } = useData();
  const userObj = contextUser || getStoredUser();
  const [users, setUsers] = useState([]);
  const [selecteduser, setSelecteduser] = useState("");
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [blockedUsers, setBlockedUsers] = useState([]);

  useEffect(() => {
    let cancelled = false;
    api.get(`https://${window.location.hostname}/api/block_list/`)
      .then((res) => {
        if (!cancelled) {
          setBlockedUsers(Array.isArray(res.data?.blocked_users) ? res.data.blocked_users : []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const blockedSet = useMemo(() => new Set(blockedUsers), [blockedUsers]);

  const handleBlockChange = (targetUsername, isBlocked) => {
    setBlockedUsers((prev) => {
      if (isBlocked) {
        return prev.includes(targetUsername) ? prev : [...prev, targetUsername];
      }
      return prev.filter((name) => name !== targetUsername);
    });
  };
  

  //========================================Here I fetch friends, not all of them, just the onces I talk with 'em===================================
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get(`https://${window.location.hostname}/api/users/`)
        setUsers(() => {
          const fetched = Array.isArray(response.data) ? response.data : [];
          if (selecteduser?.username && !fetched.some((u) => u.username === selecteduser.username)) {
            return [selecteduser, ...fetched];
          }
          return fetched;
        });
      } catch {
        toast.error("Error fetching friends list");
      }
    };
    fetchUsers();
    // Refresh the list when a message arrives; the open conversation is kept in it.
  }, [datas]); // eslint-disable-line react-hooks/exhaustive-deps
  

//====================================== Just Test Code ================================================================
  //This was just a test code but I developed it, so maybe I'll keep it. (fetch the previouss messages from Database with paginator)
  const [page, setPage] = useState(1);

  const fetchMessages = async (selectedusername) => {
    try {
        const response = await api.get(`https://${window.location.hostname}/api/loadmessages/?user1=${userObj.username}&user2=${selectedusername}&page=${page}`);
        response.data.results.reverse();
        setMessages(prevMessages => [...response.data.results, ...prevMessages]);
    } 
    catch  {
      // console.log('No more messages available');
      console.log("");
    }
  };

//====================================== End Test Code =================================================================
//select user(The user I wanna talk to it) and Load messages in between
  const selectUser = (friend) => {
    if (!friend?.username) return;
    if (selecteduser?.username !== friend.username) {
      setPage(1);
      setMessages([]);
      setSelecteduser(friend);
    }
    setUsers((prev) => {
      if (prev.some((u) => u.username === friend.username)) return prev;
      return [friend, ...prev];
    });
    setSearchQuery("");
    setOpen(false);
  };

  const handleSearchSubmit = async (rawQuery) => {
    const query = (rawQuery ?? searchQuery).trim();
    if (!query) {
      setOpen(true);
      return;
    }
    if (query.toLowerCase() === userObj?.username?.toLowerCase()) {
      toast.info("That's your own account.");
      return;
    }
    const localMatch = users.find((u) => u?.username?.toLowerCase() === query.toLowerCase());
    if (localMatch) {
      selectUser(localMatch);
      return;
    }
    try {
      const res = await api.get(`https://${window.location.hostname}/api/friend_profile/${encodeURIComponent(query)}/`);
      if (res.data?.username) {
        selectUser(res.data);
      } else {
        toast.error("Player not found");
      }
    } catch {
      toast.error(`No user found named "${query}"`);
    }
  };

//==========================================================unreaded messages (works only in real-time)============================================================
  // const UnreadedMessages = (friends, sender_name) => {
  //   friends.map((friend) => {
  //     if(!friend?.mes_count)
  //       friend.mes_count = null;
  //     if(friend.username === sender_name)
  //     {
  //       console.log("seeen indisde: ", sender_name);
  //       friend.mes_count += 1;
  //     }
  //   });
  // }
  useEffect(() => {
    if (datas.length > 0) {
      setMessages((prevMessages) => [...prevMessages, ...datas]);//concatenate the loaded messages && real-time messages
      // UnreadedMessages(users, datas[0]?.senderName);//call the UnreadedMessages
      setDatas([]);//clear real-time data (messages)
    }
  }, [datas, setDatas]);
  
//==============================================================================================================================================================================

const [open, setOpen] = useState(false);
let menuRef = useRef(null);

useEffect(() =>{
  let handler = (e)=>{
    if(menuRef.current && !menuRef.current.contains(e.target))
      setOpen(false);
  };
  let keyHandler = (e) => {
    if (e.key === "Escape") setOpen(false);
  };

  document.addEventListener("mousedown", handler);
  document.addEventListener("keydown", keyHandler);
  return () =>{
    document.removeEventListener("mousedown", handler);
    document.removeEventListener("keydown", keyHandler);
  };
}, []);

useEffect(() =>{
  if(selecteduser)
  {
    fetchMessages(selecteduser.username);
  }
}, [page, selecteduser]); // eslint-disable-line react-hooks/exhaustive-deps -- fetchMessages reads the same page
  return (
    <div className="chat-section">
      <div className='left-section'>
        <div className='top-left-section'>
          <Header profilePicture={userObj?.profile_image} name={userObj?.username}/>
          <div className="search-dropdown-wrap" ref={menuRef}>
            <SearchBar
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onSubmit={handleSearchSubmit}
              onClear={() => {
                setSearchQuery("");
                setOpen(true);
              }}
            />
            <div className="friends-section">
              {open === true && (
                <AllFriends
                  selectUser={selectUser}
                  searchQuery={searchQuery}
                  currentUsername={userObj?.username || ""}
                />
              )}
            </div>
          </div>
        </div>

          <div className='users-section'>
            {users.length > 0 ? (
              <ul>
                {users.map((friend, index) => (
                  <li key={friend.id || friend.username || index} onClick={() => selectUser(friend)}>
                    <MsgCard
                      friend={{ ...friend, is_blocked: blockedSet.has(friend.username) }}
                      status={false}
                      selectuser={selecteduser}
                      isActive={selecteduser?.username === friend.username}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-threads">No conversations yet. Click search above to message a friend.</p>
            )}
          </div>
      </div>
      
    {selecteduser ? (
      <div className="right-sec">
          <RightSec
            messages={messages}
            selecteduser={{ ...selecteduser, is_blocked: blockedSet.has(selecteduser.username) }}
            setPage={setPage}
            page={page}
            onBlockChange={handleBlockChange}
          />
      </div>
    ) : (     
      <div className='no-conv'>
        <div className="no-conv-radar">
          <img src={chats} alt="" className="prfpicture" />
        </div>
        <h3 className="no-conv-title">No conversation open</h3>
        <p className="no-conv-subtitle">Pick a conversation on the left, or search for a friend to start chatting.</p>
      </div> 
      )}
    </div>
  );
};

export default Users;
