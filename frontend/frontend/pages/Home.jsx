import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../style/Home.css";
import logo from "../assets/logo.svg";
import firstWin from "../assets/badges/first-win.svg";
import gold from "../assets/badges/gold.svg";
import champion from "../assets/badges/champion.svg";
import Login from "../pages/Login";
import Register from "../pages/Register";
import Avatar from "../components/Avatar";
import DemoCourt from "../components/home/DemoCourt";
import { isSignedIn } from "../auth";

const Icon = ({ d }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="hm-feature-icon">
        <path d={d} />
    </svg>
);

const FEATURES = [
    {
        title: "Ranked online matches",
        body: "Get paired with a live opponent in seconds. Every win and loss moves your score, your level and your place on the leaderboard.",
        icon: "M4 18 L10 12 L14 16 L20 8 M15 8 H20 V13",
    },
    {
        title: "Eight-player tournaments",
        body: "Enter eight names, get a shuffled bracket, and play it out on one keyboard until a champion is left standing.",
        icon: "M4 5 H8 V9 M4 15 H8 V19 M8 7 H12 V17 H8 M12 12 H16 M16 9 H20 V15 H16 Z",
    },
    {
        title: "Friends & chat",
        body: "Add friends, see who is online, message them directly and send a game invite straight from the conversation.",
        icon: "M4 6 H20 V16 H10 L6 20 V16 H4 Z",
    },
    {
        title: "Badges & stats",
        body: "Earn badges as you level up, follow your rating over time, and see how you do against your regular rivals.",
        icon: "M12 3 L14.6 8.6 L20.6 9.2 L16 13.2 L17.3 19.2 L12 16.1 L6.7 19.2 L8 13.2 L3.4 9.2 L9.4 8.6 Z",
        badges: [firstWin, gold, champion],
    },
];

const STEPS = [
    ["Sign in", "With Google or an email and password. New accounts take under a minute."],
    ["Pick a mode", "Ranked online, against the bot, two players on one keyboard, or a tournament."],
    ["Climb", "Win to gain points and levels, unlock badges, and chase the top of the board."],
];

const PODIUM_ORDER = [1, 0, 2];

function useTopPlayers() {
    const [players, setPlayers] = useState(null);
    useEffect(() => {
        const ctrl = new AbortController();
        fetch("/api/leaderboard/top/", { signal: ctrl.signal, credentials: "omit" })
            .then((res) => (res.ok ? res.json() : []))
            .then((rows) => setPlayers(Array.isArray(rows) ? rows : []))
            .catch(() => { if (!ctrl.signal.aborted) setPlayers([]); });
        return () => ctrl.abort();
    }, []);
    return players;
}

function TopPlayers({ players }) {
    if (!players || players.length === 0) return null;
    const order = PODIUM_ORDER.filter((i) => players[i]);
    return (
        <section className="hm-section hm-top" aria-labelledby="hm-top-title">
            <div className="hm-section-head">
                <h2 id="hm-top-title">Top of the board</h2>
                <p>The current leaders. Can you knock them off?</p>
            </div>
            <ol className="hm-podium">
                {order.map((i) => {
                    const p = players[i];
                    const games = (p.wins || 0) + (p.loss || 0);
                    return (
                        <li key={p.username} className={`hm-podium-spot is-${i + 1}`}>
                            <span className="hm-podium-rank" aria-label={`Rank ${p.rank}`}>{p.rank}</span>
                            <Avatar src={p.profile_image} name={p.username} className="hm-podium-avatar" />
                            <span className="hm-podium-name">{p.username}</span>
                            <span className="hm-podium-score"><strong>{p.rating}</strong> rating</span>
                            <span className="hm-podium-meta">
                                Lv {p.level}{games ? ` · ${Math.round((p.wins / games) * 100)}% wins` : ""}
                            </span>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

function Home() {
    const [modal, setModal] = useState(null);   // "login" | "register" | null
    const signedIn = isSignedIn();
    const players = useTopPlayers();

    useEffect(() => {
        if (!modal) return undefined;
        const onKey = (e) => { if (e.key === "Escape") setModal(null); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [modal]);

    const playNow = signedIn
        ? <Link to="/game" className="hm-btn hm-btn-primary">Play now</Link>
        : <button type="button" className="hm-btn hm-btn-primary" onClick={() => setModal("login")}>Play now</button>;

    return (
        <div className="home_all">
            <header className="hm-nav">
                <img src={logo} alt="Ping Pong" className="hm-logo" />
                {signedIn
                    ? <Link to="/Profil" className="hm-btn hm-btn-ghost">Open my profile</Link>
                    : <button type="button" className="hm-btn hm-btn-ghost" onClick={() => setModal("login")}>Sign in</button>}
            </header>

            <main>
                <section className="hm-hero">
                    <div className="hm-hero-copy">
                        <p className="hm-eyebrow">Real-time 1v1 ping pong in your browser</p>
                        <h1>Fast rallies.<br /><span>Real rivals.</span></h1>
                        <p className="hm-lede">
                            Jump into ranked online matches, run eight-player tournaments with friends,
                            and climb the leaderboard. Free to play, nothing to install.
                        </p>
                        <div className="hm-ctas">
                            {playNow}
                            {!signedIn && (
                                <button type="button" className="hm-btn hm-btn-secondary" onClick={() => setModal("register")}>
                                    Create an account
                                </button>
                            )}
                        </div>
                        {!signedIn && <p className="hm-cta-note">Sign in with Google or with email.</p>}
                    </div>
                    <DemoCourt />
                </section>

                <section className="hm-section" aria-labelledby="hm-features-title">
                    <div className="hm-section-head">
                        <h2 id="hm-features-title">Everything in one place</h2>
                    </div>
                    <ul className="hm-features">
                        {FEATURES.map((f) => (
                            <li key={f.title} className="hm-feature">
                                <Icon d={f.icon} />
                                <h3>{f.title}</h3>
                                <p>{f.body}</p>
                                {f.badges && (
                                    <div className="hm-feature-badges" aria-hidden="true">
                                        {f.badges.map((b) => <img key={b} src={b} alt="" />)}
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>

                <TopPlayers players={players} />

                <section className="hm-section" aria-labelledby="hm-steps-title">
                    <div className="hm-section-head">
                        <h2 id="hm-steps-title">How it works</h2>
                    </div>
                    <ol className="hm-steps">
                        {STEPS.map(([title, body], i) => (
                            <li key={title}>
                                <span className="hm-step-num" aria-hidden="true">{i + 1}</span>
                                <h3>{title}</h3>
                                <p>{body}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="hm-ctas hm-ctas-end">{playNow}</div>
                </section>
            </main>

            <footer className="hm-footer">
                <img src={logo} alt="" />
                <span>Ping Pong · a real-time multiplayer game</span>
            </footer>

            {modal && (
                <div className="hm-overlay" onClick={() => setModal(null)}>
                    <div className="hm-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                        {modal === "login" && <Login onClose={() => setModal(null)} />}
                        {modal === "register" && <Register onClose={() => setModal(null)} />}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Home;
