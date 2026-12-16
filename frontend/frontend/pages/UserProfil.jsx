import React, { useState, useEffect } from "react";
import { useData } from "../DatasContext";
import api from "../api";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import "../style/UserProfil.css";
import User from "../components/User";
import Achievement from "../components/Achievement";
import Search from "../components/Search";
import MatchHistory from "../components/MatchHistory";
import BarChart from "./game/GamePages/bonus/BarChart";
import PageSkeleton from "../components/PageSkeleton";

function UserProfil() {
    const { username } = useParams();
    const navigate = useNavigate();
    const [friendprofile, setFriendprofile] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const { user: me } = useData();

    useEffect(() => {
        if (!username) return;
        let cancelled = false;
        setFriendprofile(null);
        setNotFound(false);

        api.get(`https://${window.location.hostname}/api/friend_profile/${encodeURIComponent(username)}/`)
            .then((res) => {
                if (cancelled) return;
                if (!res.data?.username) {
                    setNotFound(true);
                    return;
                }
                setFriendprofile(res.data);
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
                <MatchHistory profile={friendprofile} me={me?.username} />
            </div>
        </div>
    );
}

export default UserProfil;