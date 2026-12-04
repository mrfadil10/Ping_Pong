import React, { useState, useEffect } from "react";
import api from "../api";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import "../style/Profil.css";
import Search from "../components/Search";
import Cprofil from "../components/Cprofil";
import Chistory from "../components/Chistory";
import Achievement from "../components/Achievement";
import PageSkeleton from "../components/PageSkeleton";
import { useData } from '../DatasContext';

function Profil() {
    const { user, setUser, setIsAuthenticated } = useData();
    const [gameHistory, setGameHistory] = useState([]);
    const [username, setUsername] = useState("");
    const [error, setError] = useState(null);

    const fetchGameHistory = async (targetUsername) => {
        const nameToFetch = targetUsername || username;
        if (!nameToFetch) {
            setError("Username is required to fetch game history.");
            return;
        }
        try {
            const response = await api.get(`https://${window.location.hostname}/api/gameresults/`, {
                params: { username: nameToFetch },
            });
            setGameHistory(Array.isArray(response.data) ? response.data : []);
            setError(null);
        } catch (err) {
            setError('Error fetching game results');
        }
    };

    const getUserProfile = async () => {
        try {
            const res = await api.get(`https://${window.location.hostname}/api/user/profile/`);
            const profileData = { ...res.data, is_online: true };
            setUser(profileData);
            setUsername(profileData.username);
            localStorage.setItem('user', JSON.stringify(profileData));
            fetchGameHistory(profileData.username);
        } catch (err) {
            toast.error(err?.response?.data?.detail || err?.message || "Failed to load profile");
        }
    };

    useEffect(() => {
        setIsAuthenticated(true);
        getUserProfile();
    }, []);

    if (!user)
        return <PageSkeleton />;

    return (
        <div className="profil_extra">
            <div className="profil_full">
                <div className="first">
                    <div className="userss"><Cprofil profile={user} /></div>
                    <div className="AS">
                        <div className="Search"><Search /></div>
                        <div className="Achievement"><Achievement profile={user} /></div>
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
                                    <Chistory profile={user} game={game} />
                                </div>
                            ))
                        ) : (
                            <p className="histo_empty">{error || "No game history found."}</p>
                        )}
                    </div>
                </div>
                <ToastContainer />
            </div>
        </div>
    );
}

export default Profil;