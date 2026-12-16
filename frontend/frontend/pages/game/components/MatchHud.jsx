import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMuted } from "../sound";
import "./MatchHud.css";

// Slim bar above the table: goal target, who uses which keys, and a way out.
// controls: [{ who: "Player 1", keys: ["W", "S"] }, ...]
export default function MatchHud({ goal, controls = [], leave = true, confirmLeave = null }) {
    const navigate = useNavigate();
    const [muted, toggleMuted] = useMuted();

    // M toggles sound during a match.
    useEffect(() => {
        const onKey = (e) => {
            if (e.key.toLowerCase() === "m" && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "")) toggleMuted();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [toggleMuted]);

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
            <div className="match-hud__actions">
                <button type="button" className="match-hud__sound" onClick={toggleMuted} aria-pressed={muted}
                    aria-label={muted ? "Sound off. Press to turn on (M)" : "Sound on. Press to mute (M)"}
                    title={muted ? "Sound off (M)" : "Sound on (M)"}>
                    {muted ? "🔇" : "🔊"}
                </button>
                {leave && (
                    <button type="button" className="match-hud__leave" onClick={handleLeave}>
                        Leave match
                    </button>
                )}
            </div>
        </div>
    );
}
