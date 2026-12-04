import React, { useState, useEffect } from "react";
import api from "../api";
import { useParams, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import "../style/UserProfil.css";
import User from "../components/User";
import Achievement from "../components/Achievement";
import Search from "../components/Search";
import Chistory from "../components/Chistory";
import BarChart from "./game/GamePages/bonus/BarChart";
import PageSkeleton from "../components/PageSkeleton";

function UserProfil() {
    const { username } = useParams();
    const navigate = useNavigate();
    const [friendprofile, setFriendprofile] = useState(null);
    const [gameHistory, setGameHistory] = useState([]);
    const [error, setError] = useState(null);
    const [notFound, setNotFound] = useState(false);

    const fetchGameHistory = async (targetUsername) => {
        try {
            const response = await api.get(`https://${window.location.hostname}/api/gameresults/`, {
                params: { username: targetUsername },
            });
            setGameHistory(Array.isArray(response.data) ? response.data : []);
            setError(null);
        } catch (err) {
            setError('Error fetching game results');
        }
    };

    useEffect(() => {
        if (!username) return;
        let cancelled = false;
        setFriendprofile(null);
        setGameHistory([]);
        setNotFound(false);
        setError(null);

        api.get(`https://${window.location.hostname}/api/friend_profile/${encodeURIComponent(username)}/`)
            .then((res) => {
                if (cancelled) return;
                if (!res.data?.username) {
                    setNotFound(true);
                    return;
                }
                setFriendprofile(res.data);
                fetchGameHistory(res.data.username);
            })
            .catch(() => {
                if (!cancelled) {
                    setNotFound(true);
                    toast.error("Player not found");
                }
            });

        return () => {
            cancelled = true;
        };
    }, [username]);

    if (notFound) {
        return (
            <div className="userprofil_full">
                <div className="Search"><Search /></div>
                <div className="user-not-found">
                    <h2>Player "{username}" not found</h2>
                    <button type="button" onClick={() => navigate("/Profil")}>Back to Profil</button>
                </div>
                <ToastContainer />
            </div>
        );
    }

    if (!friendprofile) {
        return <PageSkeleton />;
    }

    return (
        <div className="userprofil_full">
            <div className="first">
                <div className="hereee">
                    <div className="user"><User friendprofile={friendprofile} /></div>
                    <div className="BarChart"><BarChart profile={friendprofile} /></div>
                </div>
                <div className="AS">
                    <div className="Search"><Search /></div>
                    <div className="Achievement"><Achievement profile={friendprofile} /></div>
                </div>
            </div>
            <div className="histo_down">
                <div className="histo">
                    <div className="title">History</div>
                </div>
                <div className="histo_all">
                    {gameHistory.length > 0 ? (
                        gameHistory.map((game) => (
                            <div key={game.id} className="History">
                                <Chistory profile={friendprofile} game={game} />
                            </div>
                        ))
                    ) : (
                        <p className="histo_empty">{error || "No game history found."}</p>
                    )}
                </div>
            </div>
            <ToastContainer />
        </div>
    );
}

export default UserProfil;