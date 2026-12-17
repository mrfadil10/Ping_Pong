import { useEffect } from "react";
import { announceNewBadges } from "../components/badgeToasts";
import api from "../api";
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import "../style/Profil.css";
import Cprofil from "../components/Cprofil";
import MatchHistory from "../components/MatchHistory";
import Achievement from "../components/Achievement";
import StatsSnapshot from "../components/stats/StatsSnapshot";
import PageSkeleton from "../components/PageSkeleton";
import { useData } from '../DatasContext';

function Profil() {
    const { user, setUser, setIsAuthenticated } = useData();
    const getUserProfile = async () => {
        try {
            const res = await api.get(`https://${window.location.hostname}/api/user/profile/`);
            const profileData = { ...res.data, is_online: true };
            setUser(profileData);
            localStorage.setItem('user', JSON.stringify(profileData));
            announceNewBadges(profileData);
        } catch (err) {
            toast.error(err?.response?.data?.detail || err?.message || "Failed to load profile");
        }
    };

    useEffect(() => {
        setIsAuthenticated(true);
        getUserProfile();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps -- load once when the page opens

    if (!user)
        return <PageSkeleton />;

    return (
        <div className="profil_extra">
            <div className="profil_full">
                <div className="first">
                    <div className="userss"><Cprofil profile={user} /></div>
                    <div className="AS">
                        <div className="Achievement"><Achievement profile={user} /></div>
                        <StatsSnapshot username={user.username} me={user.username} />
                    </div>
                </div>
                <div className="histo_down">
                    <MatchHistory profile={user} />
                </div>
            </div>
        </div>
    );
}

export default Profil;