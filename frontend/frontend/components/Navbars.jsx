import { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import Logo from '../assets/logo.svg';
import profileIcon from '../assets/profile-logo.svg';
import dashboardIcon from '../assets/Dashboard.svg';
import gameIcon from '../assets/game_logo.svg';
import chatIcon from '../assets/Chat.svg';
import leaderboardIcon from '../assets/Leaderboard.svg';
import settingsIcon from '../assets/Settings.svg';
import logoutIcon from '../assets/logout.svg';
import '../style/Navbar.css';
import Logout from '../pages/Logout';
import { MobileSearch, Notifications } from './topbar/TopBar';
import useMediaQuery, { COMPACT } from './useMediaQuery';

const navLinks = [
    { to: '/Profil', label: 'Profile', icon: profileIcon },
    { to: '/Stats', label: 'Stats', icon: dashboardIcon },
    { to: '/Chat', label: 'Chat', icon: chatIcon },
    { to: '/LeaderBoard', label: 'Leaderboard', icon: leaderboardIcon },
    { to: '/Settings', label: 'Settings', icon: settingsIcon },
];

function Navbars() {
    const [mobileOpen, setMobileOpen] = useState(false);
    const compact = useMediaQuery(COMPACT);
    const location = useLocation();
    const navRef = useRef(null);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!mobileOpen) return;
        const handleOutside = (e) => {
            if (navRef.current && !navRef.current.contains(e.target)) {
                setMobileOpen(false);
            }
        };
        const handleEscape = (e) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [mobileOpen]);

    const PLAY = { to: '/game', label: 'Play', icon: gameIcon };
    const onGameMenu = location.pathname.startsWith(PLAY.to);
    const currentRoute = [PLAY, ...navLinks].find((item) => location.pathname.startsWith(item.to));
    const EXTRA_TITLES = [
        ['/friend_profile', 'Player'], ['/DataRights', 'Privacy'], ['/PrivacyPolicy', 'Privacy'],
        ['/RestoreAccount', 'Restore account'], ['/tournament', 'Tournament'], ['/show', 'Tournament'],
        ['/soloGame', 'Solo match'], ['/localeGame', 'Local match'], ['/randomlyGame', 'Online match'],
    ];
    const extraTitle = EXTRA_TITLES.find(([prefix]) => location.pathname.startsWith(prefix))?.[1];

    return (
        <nav className={`navbars${mobileOpen ? ' mobile-open' : ''}`} ref={navRef} aria-label="Primary Navigation">
            <div className="nav-mobile-bar">
                <div className="nav-mobile-brand">
                    <img className="mobile-logo" src={Logo} alt="Ping Pong Logo" />
                    <span className="nav-mobile-title">{currentRoute ? currentRoute.label : (extraTitle || 'Ping Pong')}</span>
                </div>
                <div className="nav-mobile-actions">
                {compact && <MobileSearch />}
                {compact && <Notifications />}
                {!onGameMenu && (
                    <NavLink to={PLAY.to} className="nav-play nav-play--compact" aria-label="Play">
                        <span className="nav-play-tri" aria-hidden="true" />
                        Play
                    </NavLink>
                )}
                <button
                    type="button"
                    className={`nav-toggle-btn${mobileOpen ? ' is-open' : ''}`}
                    onClick={() => setMobileOpen((prev) => !prev)}
                    aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    aria-expanded={mobileOpen}
                >
                    <span></span>
                    <span></span>
                    <span></span>
                </button>
                </div>
            </div>

            <div className="nav-drawer">
                <div className="top">
                    <div className="image">
                        <img className="logo" src={Logo} alt="Ping Pong Logo" />
                        <div className="ligne"></div>
                    </div>

                    <NavLink
                        to={PLAY.to}
                        className={({ isActive }) => `nav-play${isActive ? ' is-active' : ''}`}
                        onClick={() => setMobileOpen(false)}
                    >
                        <span className="nav-play-tri" aria-hidden="true" />
                        Play
                    </NavLink>

                    <div className="vcontent">
                        {navLinks.map(({ to, label, icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                style={{ textDecoration: 'none' }}
                                onClick={() => setMobileOpen(false)}
                            >
                                {({ isActive }) => (
                                    <div className={isActive ? 'active' : ''}>
                                        <img src={icon} alt={`${label} icon`} />
                                        <h1>{label}</h1>
                                    </div>
                                )}
                            </NavLink>
                        ))}
                    </div>
                </div>

                <div className="nlogout">
                    <div className="ligne"></div>
                    <div className="log">
                        <Logout icon={logoutIcon} />
                    </div>
                </div>
            </div>
        </nav>
    );
}

export default Navbars;
