import { createContext, useContext, useState, useEffect } from 'react';
import { announceNewBadges } from "./components/badgeToasts";
import api from "./api";
import { isSignedIn } from "./auth";
import useWebSocket from "react-use-websocket";
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const DatasContext = createContext();

export const DatasProvider = ({ children }) => {
  // Signed in from an earlier visit: load the profile and notifications on any page.
  const [isAuthenticated, setIsAuthenticated] = useState(isSignedIn);
  const [user, setUser] = useState(null);
  const [Notifs, setNotifications] = useState([]);
  const [color, setColor] = useState("black");
  const [round, setRound] = useState(5);


  const getUserProfile = async () => {
    try {
      const res = await api.get(`https://${window.location.hostname}/api/user/profile/`);
      res.data.is_online = true;
      localStorage.setItem('user', JSON.stringify(res.data));
      setUser(res.data);
      announceNewBadges(res.data);
    } catch (err) {
      toast.error(err?.response?.data?.detail || err?.message || "Failed to load profile");
    }
  };
  
  const loadNotifications = async () => {
    try {
      const res = await api.get(`https://${window.location.hostname}/api/loadnotifications/`);
      setNotifications(res.data);
    } catch (err) {
      toast.error(err?.response?.data?.detail || err?.message || "Failed to load notifications");
    }
  };
  
  //======================== Check user if authed, then fetch the profile and laod notificationzzz from DB========================
  useEffect(() => {
    if (isAuthenticated && !user)
      getUserProfile();
    if (isAuthenticated && Notifs.length === 0)
      loadNotifications();
    // Runs when the player signs in; the checks only avoid refetching what is already loaded.
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Forget the signed-in player (closes the chat socket too, as its URL needs a user).
  const signOutLocally = () => {
    setIsAuthenticated(false);
    setUser(null);
    setNotifications([]);
    setFriendReq(null);
    setInviteGame(null);
    setDatas([]);
  };
  
  //===============================================================================================

  
  useEffect(() => {
    const userObj = localStorage.getItem("user");
    if (userObj) {
      try {
        const parsed = JSON.parse(userObj);
        if (parsed && typeof parsed === 'object') {
          setUser(parsed);
        }
      } catch {
        localStorage.removeItem("user");
      }
    }
  }, []);
  
  const [datas, setDatas] = useState([]);
  const [FriendReq, setFriendReq] = useState(null);
  const [InviteGame, setInviteGame] = useState(null);
  // The socket is authenticated by the session cookie the browser sends with it.
  const wsUrl = user?.username
      ? `wss://${window.location.hostname}/api/ws/prvchat/${user.username}/`
      : null;

  const { sendJsonMessage, getWebSocket } = useWebSocket(wsUrl, {
    onOpen: () => {
      // console.log("WS Connected!"); 
      console.log("");
    },
    onClose: () => {
      // console.log("WS Disconnected!");
      console.log("");
    },
    onMessage: (e) => {
      const data = JSON.parse(e.data);
      if(data.typeofmsg === "friend_request") {
        setFriendReq(data);
        if (data?.senderName) {
          setNotifications((prev) => {
            const exists = prev.some((item) => (item?.username || item?.senderName) === data.senderName);
            return exists ? prev : [{ username: data.senderName, senderName: data.senderName }, ...prev];
          });
        }
      } else if(data.typeofmsg === "invite_to_game") {
        setInviteGame(data);
      } else if(data.typeofmsg === "status_update") {
        localStorage.setItem('online_users', JSON.stringify(data?.online_users || []));
      } else {
        setDatas((prevMessages) => [...prevMessages, data]);
      }
    }
  });
    useEffect(() => {
      return () => {
        const socket = getWebSocket();
        if (socket) socket.close();
      };
    }, [sendJsonMessage, getWebSocket]);

  return (
    <DatasContext.Provider value={{ signOutLocally, datas, setDatas, FriendReq, setFriendReq, InviteGame, Notifs, setNotifications, loadNotifications, user, setUser, isAuthenticated, setIsAuthenticated, sendJsonMessage,
      color, setColor, round, setRound,
      }}>
        {children}
      </DatasContext.Provider>
  );
};

export const useData = () => useContext(DatasContext);
