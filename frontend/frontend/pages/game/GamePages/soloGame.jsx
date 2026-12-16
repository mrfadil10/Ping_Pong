import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from "../../../api";
import LocalMatch from '../components/LocalMatch';
import WinComp from '../components/WinComp';
import LoseComp from '../components/LoseComp';

// You (left) against the bot (right).
const SoloGame = () => {
    const { color, round } = useLocation().state || {};
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [result, setResult] = useState(null);
    const [matchNo, setMatchNo] = useState(0);
    const actions = [
        { label: "Rematch", primary: true, onClick: () => { setResult(null); setMatchNo((n) => n + 1); } },
        { label: "Game menu", onClick: () => navigate('/game') },
    ];

    useEffect(() => {
        api.get(`https://${window.location.hostname}/api/user/profile/`)
            .then((res) => setProfile(res.data))
            .catch(() => toast.error("Couldn't load your profile."));
    }, []);

    return (
        <>
            {result && (
                <div className='winlose'>
                    {result.winner === 1
                        ? <WinComp obj={profile} text="YOU WIN" score={result.score} actions={actions} />
                        : <LoseComp obj={profile} text="YOU LOSE" score={result.score} actions={actions} />}
                </div>
            )}
            <div className="pong-game-container">
                <LocalMatch
                    key={matchNo}
                    mode="solo"
                    goal={round || 5}
                    table={color || "black"}
                    left={{ name: profile?.username || "You", avatar: profile?.profile_image }}
                    right={{ name: "Bot" }}
                    onEnd={setResult}
                />
            </div>
        </>
    );
};

export default SoloGame;
