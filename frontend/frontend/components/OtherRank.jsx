import React from "react";
import "../style/OtherRank.css";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";


function OtherRank({ index, user }) {
    const isEvenRank = (index + 1) % 2 === 0; // Vérifie si le rang est pair ou impair
    const rankClass = isEvenRank ? "even-rank" : "odd-rank"; // Alterne la classe
    
    return (
        <div className={`other-ranks ${rankClass}`}>
            <div className="right">
            <div><Avatar src={user.profile_image} name={user.username} className="image"/></div>
            <div><Link to={`/friend_profile/${user.username}`} className="username" style={{ textDecoration: 'none' }}>{user.username}</Link></div>
            </div>
            <div className="rank">Rank {index + 1}</div>
            <div className="score">
                <div>Score</div>
                <div>{user.score}</div>
            </div>
        </div>
    );
}

export default OtherRank;
