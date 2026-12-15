import { useNavigate } from "react-router-dom";
import "./MatchHud.css";

// Slim bar above the table: goal target, who uses which keys, and a way out.
// controls: [{ who: "Player 1", keys: ["W", "S"] }, ...]
export default function MatchHud({ goal, controls = [], leave = true, confirmLeave = null }) {
    const navigate = useNavigate();

    const handleLeave = () => {
        if (confirmLeave && !window.confirm(confirmLeave)) return;
        navigate("/game");
    };

    return (
        <div className="match-hud" role="group" aria-label="Match info">
            {goal ? (
                <span className="match-hud__goal">
                    First to <strong>{goal}</strong>
                </span>
            ) : <span />}
            <ul className="match-hud__controls" aria-label="Controls">
                {controls.map(({ who, keys }) => (
                    <li key={who}>
                        <span className="match-hud__who">{who}</span>
                        {keys.map((k) => <kbd key={k}>{k}</kbd>)}
                    </li>
                ))}
            </ul>
            {leave ? (
                <button type="button" className="match-hud__leave" onClick={handleLeave}>
                    Leave match
                </button>
            ) : <span />}
        </div>
    );
}
