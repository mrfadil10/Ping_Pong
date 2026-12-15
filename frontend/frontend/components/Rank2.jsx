import React from "react";
import "../style/Rank2.css"
import tropher from "../assets/second.png"
import { Link } from "react-router-dom";
import Avatar from "./Avatar";



function Rank2({ user }) {

    return (
        <div className="second-rank">
            <div className="rank">{user.score}</div>
            <div className="middle">
            <div><Link to={`/friend_profile/${user.username}`} className="username" style={{ textDecoration: 'none' }}>{user.username}</Link></div>
                <div><Avatar src={user.profile_image} name={user.username} className="image"/></div>
            </div>
            <div ><img src={tropher} alt="flag" className="tropher"/></div>
        </div>
    );
}

export default Rank2;
