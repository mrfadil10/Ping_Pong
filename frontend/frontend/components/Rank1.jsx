import React from "react";
import "../style/Rank1.css"
import tropher from "../assets/first.png"
import { Link } from "react-router-dom";
import Avatar from "./Avatar";

function Rank1({ user }) {

    return (
        <div className="first-rank">
                <div ><img src={tropher} alt="flag" className="tropher"/></div>
                <div className="middle">
                    <div><Avatar src={user.profile_image} name={user.username} className="image"/></div>
                    <div><Link to={`/friend_profile/${user.username}`} className="username" style={{ textDecoration: 'none' }}>{user.username}</Link></div>

                </div>
                <div className="rank">{user.score}</div>
        </div>
    );
}

export default Rank1;
