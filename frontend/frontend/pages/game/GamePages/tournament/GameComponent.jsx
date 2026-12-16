import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LocalMatch from '../../components/LocalMatch';

// One tournament match; the parent shows the result and moves to the next one.
const GameComponent = ({ x, player1, player2, round, color, onGameEnd }) => {
    const navigate = useNavigate();

    useEffect(() => {
        if (!player1 || !player2) navigate('/game');   // page reloaded mid-tournament
    }, [player1, player2, navigate]);

    return (
        <div className="tround_all">
            <div className="tround"><h2>Round {x}: {player1} vs {player2}</h2></div>
            <LocalMatch
                key={x}
                mode="local"
                goal={round || 1}
                table={color || "black"}
                left={{ name: player1 || "Left" }}
                right={{ name: player2 || "Right" }}
                leave={false}
                onEnd={({ winner }) => onGameEnd?.(winner === 1 ? player1 : player2)}
            />
        </div>
    );
};

export default GameComponent;
