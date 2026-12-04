import React, { useState } from 'react';
import '../../GameCss/TournamentSetup.css';
import '../game';
import '../../components/popup.css';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useData } from '../../../../DatasContext';
import usernameIcon from '../../../../assets/username-icon.svg';

const My_tournament = ({ isOpen, onClose }) => {
  const { players, setPlayers } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const getPlayers = () => {
    return [...players].sort(() => Math.random() - 0.5);
  };

  const handleTournament = () => {
    const shuffled = getPlayers();
    const trimmed = shuffled.map((p) => p.trim());
    if (!trimmed.every((player) => player !== '')) {
      toast.error('Please enter names for all 8 players');
      return;
    }
    const uniquePlayers = new Set(trimmed);
    if (uniquePlayers.size !== trimmed.length) {
      toast.error('Players must have unique names');
      return;
    }
    setPlayers(trimmed);
    navigate('/show');
  };

  const handleInputChange = (index, value) => {
    const newPlayers = [...players];
    newPlayers[index] = value;
    setPlayers(newPlayers);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  return (
    <div className="card_extra">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Participants</h2>
        </div>

        <div className="search-container">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter participants..."
          />
        </div>

        <div className="participants-grid">
          {[...Array(8)].map((_, index) => {
            const value = players[index] || '';
            const isMatch =
              normalizedQuery !== '' &&
              value.toLowerCase().includes(normalizedQuery);
            return (
              <div
                key={index}
                className="participant-input"
                style={
                  isMatch
                    ? { outline: '2px solid #7c3aed', backgroundColor: '#efeafd' }
                    : undefined
                }
              >
                <img src={usernameIcon} alt="Player icon" />
                <input
                  type="text"
                  className="username-input"
                  value={value}
                  onChange={(e) => handleInputChange(index, e.target.value)}
                  placeholder={`Player ${index + 1}`}
                />
              </div>
            );
          })}
        </div>

        <div className="button-container">
          <button onClick={onClose} className="button button-cancel">Cancel</button>
          <button onClick={handleTournament} className="button button-start">Start</button>
        </div>
      </div>
    </div>
  );
};

export default My_tournament;
