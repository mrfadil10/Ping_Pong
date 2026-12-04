import React from 'react';
import './header.css';

function resolveAvatar(path) {
  if (!path) return '/media/profile_images/default_profile_image.jpg';
  if (path.startsWith('http') || path.startsWith('/')) return path;
  return `/media/${path}`;
}

const Header = ({ profilePicture }) => {
  return (
    <div className="header-card">
      <img
        src={resolveAvatar(profilePicture)}
        alt="Profile"
        className="profile-picture"
        onError={(e) => {
          e.currentTarget.src = '/media/profile_images/default_profile_image.jpg';
        }}
      />
      <div className="header-info">
        <h3 className="header-name">Comms</h3>
        <span className="header-tag">LIVE LINK</span>
      </div>
    </div>
  );
};

export default Header;