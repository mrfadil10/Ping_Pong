import React from "react";
import { Link } from "react-router-dom";
import "../style/History.css";
import Avatar from "./Avatar";

function formatDate(iso) {
    if (!iso) return "-";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

// One row of match history, always told from the profile owner's point of view:
// the owner is on the left, their score comes first, and the outcome is theirs.
function Chistory({ profile, game }) {
    const ownerIsP2 = Boolean(profile?.username && game?.player2 === profile.username);
    const me = ownerIsP2
        ? { name: game?.player2, image: game?.imagePlayer2, score: game?.player2_score }
        : { name: game?.player1, image: game?.imagePlayer1, score: game?.player1_score };
    const them = ownerIsP2
        ? { name: game?.player1, image: game?.imagePlayer1, score: game?.player1_score }
        : { name: game?.player2, image: game?.imagePlayer2, score: game?.player2_score };

    const isVictory = game?.winner === profile?.username;
    const outcomeLabel = isVictory ? "Victory" : "Defeat";
    const tone = isVictory ? "victory" : "defeat";

    return (
        <div className={`history ${tone}-row`}>
            <div className="content">
                <div className="user">
                    <Avatar src={me.image} name={me.name} className="image" />
                    <h1 className="username">{me.name}</h1>
                </div>
                <h1 className={tone}>{outcomeLabel}</h1>
                <div className="user">
                    <h1 className="username">
                        <span className="vs-label">vs </span>
                        <Link to={`/friend_profile/${them.name}`} className="history-opponent">{them.name}</Link>
                    </h1>
                    <Avatar src={them.image} name={them.name} className="image" />
                </div>
                <div className="score">
                    <h1 className="username">Score</h1>
                    <h1 className={tone}>
                        {me.score} : {them.score}
                    </h1>
                </div>
                <div className="history-date">{formatDate(game?.created_at)}</div>
            </div>
        </div>
    );
}

export default Chistory;
