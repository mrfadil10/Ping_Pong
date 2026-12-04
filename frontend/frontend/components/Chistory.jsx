import React from "react";
import "../style/History.css";

function resolveMedia(path) {
    if (!path) return "/media/profile_images/default_profile_image.jpg";
    if (path.startsWith("http") || path.startsWith("/")) return path;
    return `/media/${path}`;
}

function Chistory({ profile, game }) {
    const isVictory = game?.winner === profile?.username;
    const outcomeLabel = isVictory ? "Victory" : "Defeat";

    return (
        <div className="history">
            <div className="content">
                <div className="user">
                    <img src={resolveMedia(game?.imagePlayer1)} alt={game?.player1 || "Player 1"} className="image" />
                    <h1 className="username">{game?.player1}</h1>
                </div>
                <h1 className={isVictory ? "victory" : "defeat"}>{outcomeLabel}</h1>
                <div className="user">
                    <h1 className="username">{game?.player2}</h1>
                    <img src={resolveMedia(game?.imagePlayer2)} alt={game?.player2 || "Player 2"} className="image" />
                </div>
                <div className="score">
                    <h1 className="username">Score</h1>
                    <h1 className={isVictory ? "victory" : "defeat"}>
                        {game?.player1_score} : {game?.player2_score}
                    </h1>
                </div>
                <div>Date: {game?.created_at ? game.created_at.slice(0, 10) : "-"}</div>
            </div>
        </div>
    );
}

export default Chistory;