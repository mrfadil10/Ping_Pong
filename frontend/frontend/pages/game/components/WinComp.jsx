import React from 'react';
import './WinComp.css';
import '../GamePages/game';
import './popup.css';
import Avatar from "../../../components/Avatar";

const WinComp = ({obj, text}) => {

  if (obj == null) {
    return (
      <div className="win_extra">
        <div className="win-screen">
          <div className="win-screen__container">
            <div className="win-screen__circle">
              <Avatar name={/PLAYER 2/i.test(String(text)) ? "Player 2" : "Player 1"} className="win-screen__image" />
              <h1 className="win-screen_name">Winner</h1>
            </div>
            <h1 className="win-screen__text">{text}</h1>
          </div>
        </div>
      </div>
    );
  }
  return (
	  <div className="win_extra">
      <div className="win-screen">
        <div className="win-screen__container">
          <div className="win-screen__circle">
            <Avatar src={obj.profile_image} name={obj.username} className="win-screen__image" />
            <h1 className="win-screen_name">{obj.username}</h1>
          </div>
          <h1 className="win-screen__text">{text}</h1>
        </div>
      </div>
    </div>
  );
};

export default WinComp;
