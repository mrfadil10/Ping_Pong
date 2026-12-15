import React from 'react';
import './header.css';
import Avatar from "../../../components/Avatar";

const Header = ({ profilePicture, name }) => {
  return (
    <div className="header-card">
      <Avatar
        src={profilePicture}
          name={name}
        alt="Profile"
        className="profile-picture"
      />
      <div className="header-info">
        <h3 className="header-name">Comms</h3>
        <span className="header-tag">LIVE LINK</span>
      </div>
    </div>
  );
};

export default Header;