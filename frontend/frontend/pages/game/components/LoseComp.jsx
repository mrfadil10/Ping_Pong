import React from 'react';
import './LoseComp.css';
import '../GamePages/game';
import './popup.css';
import Avatar from "../../../components/Avatar";

const LoseComp = ({obj, text}) => {
  if (obj == null) {
    return (
      <div className="win_extra">
        <div className="win-screen">
          <div className="win-screen__container">
            <div className="win-screen__circle">
              <Avatar name={/PLAYER 2/i.test(String(text)) ? "Player 2" : "Player 1"} className="win-screen__image" />
              <h1 className="win-screen_name">Player</h1>
            </div>
            <h1 className="win-screen__text">{text}</h1>
          </div>
        </div>
      </div>
    );
  }
  return (
	<div className="lose_extra">
    <div className="lose-screen">
      <div className="lose-screen__container">
        <div className="lose-screen__circle">
          <Avatar src={obj.profile_image} name={obj.username} className="lose-screen__image" />
		      <h1 className="lose-screen_name">{obj.username}</h1>
        </div>
        <h1 className="lose-screen__text">{text}</h1>
      </div>
    </div>
    </div>
  );
};

export default LoseComp;
