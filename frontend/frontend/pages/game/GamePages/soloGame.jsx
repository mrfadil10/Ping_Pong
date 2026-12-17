import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from "../../../api";
import LocalMatch from '../components/LocalMatch';
import { BOT_LEVELS, saveBotLevel, savedBotLevel } from '../useLocalPong';
import WinComp from '../components/WinComp';
import LoseComp from '../components/LoseComp';

// You (left) against the bot (right).
const SoloGame = () => {
    const { color, round, level: picked } = useLocation().state || {};
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [result, setResult] = useState(null);
    const [matchNo, setMatchNo] = useState(0);
    const [level, setLevel] = useState(() => (picked in BOT_LEVELS ? picked : savedBotLevel()));

    const levels = Object.keys(BOT_LEVELS);
    const harder = levels[levels.indexOf(level) + 1];
    const again = (next = level) => { setLevel(next); saveBotLevel(next); setResult(null); setMatchNo((n) => n + 1); };
    // Beat the bot: offer the next level up first.
    const actions = [
        ...(result?.winner === 1 && harder ? [{ label: `Try ${BOT_LEVELS[harder].label}`, primary: true, onClick: () => again(harder) }] : []),
        { label: "Rematch", primary: !(result?.winner === 1 && harder), onClick: () => again() },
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
                        ? <WinComp obj={profile} text="YOU WIN" kicker={`You beat the ${BOT_LEVELS[level].label} bot`} score={result.score} actions={actions} />
                        : <LoseComp obj={profile} text="YOU LOSE" kicker={`The ${BOT_LEVELS[level].label} bot won`} score={result.score} actions={actions} />}
                </div>
            )}
            <div className="pong-game-container">
                <LocalMatch
                    key={matchNo}
                    mode="solo"
                    goal={round || 5}
                    table={color || "black"}
                    left={{ name: profile?.username || "You", avatar: profile?.profile_image }}
                    level={level}
                    right={{ name: "Bot", tag: BOT_LEVELS[level].label }}
                    onEnd={setResult}
                />
            </div>
        </>
    );
};

export default SoloGame;
