import FriendsList from '../components/FriendsList';
import { useNavigate } from 'react-router-dom';
import { currentIndex, loadTournament } from './tournament/bracket';
import { useState } from 'react';
import { BOT_LEVELS, saveBotLevel, savedBotLevel } from '../useLocalPong';
import '../GameCss/game.css';
import '../../../App.css';
import { useData } from '../../../DatasContext';
import soloIcon from '../../../assets/Solo.svg';
import friendsIcon from '../../../assets/Friends.svg';
import randomIcon from '../../../assets/Random.svg';
import blackBoardIcon from '../../../assets/BlackBoard.svg';
import whiteBoardIcon from '../../../assets/WhiteBoard.svg';
import purpleBoardIcon from '../../../assets/PurpleBoard.svg';

function Game() {
	const [mode, setMode] = useState('solo');
	const {color, setColor} = useData();
	const {round, setRound} = useData();

	const [botLevel, setBotLevel] = useState(savedBotLevel);
	const pickBotLevel = (level) => { setBotLevel(level); saveBotLevel(level); };

	const navigate = useNavigate();
	const [isFriendsListOpen, setIsFriendsListOpen] = useState(false);

	// A tournament in progress in this tab can be resumed from here.
	const [tournament] = useState(loadTournament);
	const resumable = tournament && currentIndex(tournament) >= 0;


    const handleFriendsClick = () => {
        setMode('friends');
        setIsFriendsListOpen(true);
    };
	


	const handleStartGame = () => {
        switch(mode) {
            case 'solo':
                navigate('/soloGame', {state: {color: color, round: round, level: botLevel}});
                break;
			case 'local':
                navigate('/localeGame', {state: {color: color, round: round}});
                break;
            case 'friends':
                navigate('/soloGame', {state: {color: color, round: round}});
                break;
            case 'random':
                navigate('/randomlyGame', {state: {color: color, round: round}});
                break;
        }
    };

	const MODES = [
		{ id: 'solo', label: 'Solo', hint: 'Practice against the bot', icon: soloIcon, onClick: () => setMode('solo') },
		{ id: 'local', label: 'Local', hint: 'Two players, one keyboard', icon: randomIcon, onClick: () => setMode('local') },
		{ id: 'friends', label: 'Friends', hint: 'Invite a friend online', icon: friendsIcon, onClick: handleFriendsClick },
		{ id: 'random', label: 'Random', hint: 'Matchmake with anyone', icon: randomIcon, onClick: () => setMode('random') },
	];
	const TABLES = [
		{ value: 'black', label: 'Black', icon: blackBoardIcon },
		{ value: 'white', label: 'White', icon: whiteBoardIcon },
		{ value: '#300863', label: 'Purple', icon: purpleBoardIcon },
	];

	return (
	<div className="game">
		<div className='mini-background gs-panel'>
			<header className="gs-head">
				<h1 className="gs-title">New match</h1>
				<p className="gs-sub">Pick a mode, a table and how many goals win.</p>
			</header>

			<section className="gs-section" aria-labelledby="gs-mode">
				<h2 id="gs-mode" className="gs-label">Mode</h2>
				<div className="gs-modes" role="radiogroup" aria-label="Game mode">
					{MODES.map(m => (
						<button key={m.id} type="button" role="radio" aria-checked={mode === m.id}
							className={`gs-mode${mode === m.id ? ' is-active' : ''}`} onClick={m.onClick}>
							<img src={m.icon} alt="" aria-hidden="true" />
							<span className="gs-mode-name">{m.label}</span>
							<span className="gs-mode-hint">{m.hint}</span>
						</button>
					))}
				</div>
			</section>

			{mode === 'solo' && (
				<section className="gs-section" aria-labelledby="gs-bot">
					<h2 id="gs-bot" className="gs-label">Bot</h2>
					<div className="gs-goals gs-levels" role="radiogroup" aria-label="Bot level">
						{Object.entries(BOT_LEVELS).map(([id, lv]) => (
							<button key={id} type="button" role="radio" aria-checked={botLevel === id}
								className={`gs-goal${botLevel === id ? ' is-active' : ''}`} onClick={() => pickBotLevel(id)}>
								{lv.label}
							</button>
						))}
					</div>
				</section>
			)}

			<section className="gs-section" aria-labelledby="gs-table">
				<h2 id="gs-table" className="gs-label">Table</h2>
				<div className="gs-tables" role="radiogroup" aria-label="Table color">
					{TABLES.map(t => (
						<button key={t.value} type="button" role="radio" aria-checked={color === t.value}
							className={`gs-table${color === t.value ? ' is-active' : ''}`} onClick={() => setColor(t.value)}>
							<img src={t.icon} alt="" aria-hidden="true" />
							<span>{t.label}</span>
						</button>
					))}
				</div>
			</section>

			<section className="gs-section" aria-labelledby="gs-goals">
				<h2 id="gs-goals" className="gs-label">First to</h2>
				<div className="gs-goals" role="radiogroup" aria-label="Goals to win">
					{[5, 7, 9].map(n => (
						<button key={n} type="button" role="radio" aria-checked={round === n}
							className={`gs-goal${round === n ? ' is-active' : ''}`} onClick={() => setRound(n)}>
							{n}
						</button>
					))}
				</div>
			</section>

			<div className="gs-actions">
				<button type="button" className='start-game gs-start' onClick={handleStartGame}>Start match</button>
				<button type="button" className='gs-secondary' onClick={() => navigate('/tournament')}>
					{resumable ? `Resume your tournament (match ${currentIndex(tournament) + 1} of 7)` : 'Set up a tournament instead'}
				</button>
			</div>
		</div>

		{isFriendsListOpen && (
            <FriendsList isOpen={isFriendsListOpen} onClose={() => setIsFriendsListOpen(false)} />
		)}
	</div>
  );
}

export default Game;
