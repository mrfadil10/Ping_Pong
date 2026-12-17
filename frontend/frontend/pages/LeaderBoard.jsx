import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import "../style/Leaderboard.css";
import Avatar from "../components/Avatar";
import { placementText } from "../components/stats/usePlayerStats";

const PODIUM_ORDER = [1, 0, 2]; // 2nd, 1st, 3rd from left to right

const winRate = (u) => {
    const games = Number(u.wins || 0) + Number(u.loss || 0);
    return games ? Math.round((Number(u.wins || 0) / games) * 100) : null;
};

function Crown() {
    return (
        <svg className="lb-crown" viewBox="0 0 48 30" aria-hidden="true">
            <path d="M4 26 V8 L14 17 L24 3 L34 17 L44 8 V26 Z" />
        </svg>
    );
}

// `place` is the podium step (1-3); `rank` is the shown rank, which players on the same rating share.
function PodiumSpot({ user, place, rank, isMe }) {
    const rate = winRate(user);
    return (
        <li className={`lb-spot is-${place}${isMe ? " is-me" : ""}`}>
            <div className="lb-spot-player">
                {place === 1 && <Crown />}
                <Link to={`/friend_profile/${user.username}`} className="lb-spot-avatar" aria-label={`${user.username}'s profile`}>
                    <Avatar src={user.profile_image} name={user.username} />
                </Link>
                <Link to={`/friend_profile/${user.username}`} className="lb-spot-name">{user.username}</Link>
                {isMe && <span className="lb-you">You</span>}
                <div className="lb-spot-score"><strong>{user.rating}</strong> rating</div>
                <div className="lb-spot-meta">
                    Lv {user.level} · {rate === null ? "no games" : `${rate}% wins`}
                </div>
            </div>
            <div className="lb-pedestal" aria-hidden="true">{rank}</div>
            <span className="visually-hidden">Rank {rank}</span>
        </li>
    );
}

function LBoard() {
    const [users, setUsers] = useState([]);
    const [status, setStatus] = useState("loading");
    const [me, setMe] = useState(null);

    useEffect(() => {
        getLeaderboard();
        api.get(`https://${window.location.hostname}/api/user/profile/`)
            .then((res) => setMe(res.data?.username || null))
            .catch(() => {});
    }, []);

    const getLeaderboard = () => {
        api
            .get(`https://${window.location.hostname}/api/user/leaderboard/`)
            .then((res) => {
                setUsers(Array.isArray(res.data) ? res.data : []);
                setStatus("ready");
            })
            .catch((err) => {
                console.error(err);
                toast.error("Error fetching leaderboard");
                setStatus("error");
            });
    };

    const mine = me ? users.find((u) => u.username === me) : null;
    const ranked = users.filter((u) => u.ranked);
    const placing = users.filter((u) => !u.ranked);
    const podium = ranked.slice(0, 3);
    const rest = ranked.slice(3);

    return (
        <div className="leaderboard_all">
            <div className="leaderboard">
                <header className="lb-head">
                    <div>
                        <h1 className="lb-title">Leaderboard</h1>
                        {status === "ready" && users.length > 0 && (
                            <p className="lb-sub">
                                {ranked.length} ranked {ranked.length === 1 ? "player" : "players"} · Elo rating, ranked after 3 matches
                            </p>
                        )}
                    </div>
                    {mine && (mine.ranked ? (
                        <div className="lb-mine">
                            <span>Your rank</span>
                            <strong>#{mine.rank}</strong>
                            <span className="lb-mine-score">{mine.rating} rating</span>
                        </div>
                    ) : (
                        <div className="lb-mine is-placing">
                            <span>Unranked</span>
                            <span className="lb-mine-score">{placementText(mine.placement_left)}</span>
                        </div>
                    ))}
                </header>

                {status === "loading" && (
                    <div className="lb-state" role="status" aria-live="polite">
                        <span className="lb-spinner" aria-hidden="true" />
                        <p>Loading rankings…</p>
                    </div>
                )}
                {status === "error" && (
                    <div className="lb-state" role="alert">
                        <p className="lb-state-title">Couldn’t load the leaderboard</p>
                        <button type="button" className="lb-retry" onClick={() => { setStatus("loading"); getLeaderboard(); }}>Try again</button>
                    </div>
                )}
                {status === "ready" && ranked.length === 0 && (
                    <div className="lb-state">
                        <p className="lb-state-title">No ranked players yet</p>
                        <p>Players are ranked after their first 3 matches.</p>
                    </div>
                )}

                {podium.length > 0 && (
                    <ol className="lb-podium" aria-label="Top three">
                        {PODIUM_ORDER.filter((i) => podium[i]).map((i) => (
                            <PodiumSpot key={podium[i].username} user={podium[i]} place={i + 1} rank={podium[i].rank} isMe={podium[i].username === me} />
                        ))}
                    </ol>
                )}

                {rest.length > 0 && (
                    <div className="lb-table" role="table" aria-label="Rankings">
                        <div className="lb-row lb-row-head" role="row">
                            <span role="columnheader">#</span>
                            <span role="columnheader">Player</span>
                            <span role="columnheader" className="lb-col-level">Level</span>
                            <span role="columnheader" className="lb-col-wl">W / L</span>
                            <span role="columnheader" className="lb-col-rate">Win rate</span>
                            <span role="columnheader" className="lb-col-score">Rating</span>
                        </div>
                        {rest.map((user) => {
                            const rank = user.rank;
                            const rate = winRate(user);
                            const isMe = user.username === me;
                            return (
                                <div className={`lb-row${isMe ? " is-me" : ""}`} role="row" key={user.username}>
                                    <span role="cell" className="lb-rank">{rank}</span>
                                    <span role="cell" className="lb-player">
                                        <Avatar src={user.profile_image} name={user.username} className="lb-avatar" />
                                        <Link to={`/friend_profile/${user.username}`} className="lb-name">{user.username}</Link>
                                        {isMe && <span className="lb-you">You</span>}
                                    </span>
                                    <span role="cell" className="lb-col-level">{user.level}</span>
                                    <span role="cell" className="lb-col-wl"><span className="lb-w">{user.wins}</span> / <span className="lb-l">{user.loss}</span></span>
                                    <span role="cell" className="lb-col-rate">
                                        {rate === null ? "—" : (
                                            <span className="lb-rate">
                                                <span className="lb-rate-bar"><span style={{ width: `${rate}%` }} /></span>
                                                {rate}%
                                            </span>
                                        )}
                                    </span>
                                    <span role="cell" className="lb-col-score">{user.rating}</span>
                                </div>
                            );
                        })}
                    </div>
                )}

                {placing.length > 0 && (
                    <section className="lb-placing" aria-labelledby="lb-placing-title">
                        <h2 id="lb-placing-title">In placement</h2>
                        <p>Ranked after 3 finished matches.</p>
                        <ul>
                            {placing.map((user) => (
                                <li key={user.username} className={user.username === me ? "is-me" : ""}>
                                    <Avatar src={user.profile_image} name={user.username} className="lb-avatar" />
                                    <Link to={`/friend_profile/${user.username}`} className="lb-name">{user.username}</Link>
                                    <span className="lb-placing-left">{user.games}/3 played</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </div>
    );
}

export default LBoard;
