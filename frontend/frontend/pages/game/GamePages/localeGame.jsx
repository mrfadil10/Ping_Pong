import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import LocalMatch from '../components/LocalMatch';
import WinComp from '../components/WinComp';

// Two players on one keyboard.
const LocalGame = () => {
    const { color, round } = useLocation().state || {};
    const navigate = useNavigate();
    const [result, setResult] = useState(null);
    const [matchNo, setMatchNo] = useState(0);
    const actions = [
        { label: "Rematch", primary: true, onClick: () => { setResult(null); setMatchNo((n) => n + 1); } },
        { label: "Game menu", onClick: () => navigate('/game') },
    ];

    return (
        <>
            {result && (
                <div className='winlose'>
                    <WinComp obj={null} text={`WINNER IS PLAYER ${result.winner}`} score={result.score} actions={actions} />
                </div>
            )}
            <div className="pong-game-container">
                <LocalMatch
                    key={matchNo}
                    mode="local"
                    goal={round || 5}
                    table={color || "black"}
                    left={{ name: "Player 1" }}
                    right={{ name: "Player 2" }}
                    onEnd={setResult}
                />
            </div>
        </>
    );
};

export default LocalGame;
