import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../api";
import { useData } from "../DatasContext";
import Avatar from "../components/Avatar";
import PageSkeleton from "../components/PageSkeleton";
import usePlayerStats from "../components/stats/usePlayerStats";
import TournamentHistory from "../components/stats/TournamentHistory";
import StatTiles from "../components/stats/StatTiles";
import RatingChart from "../components/stats/RatingChart";
import FormStrip from "../components/stats/FormStrip";
import Rivals from "../components/stats/Rivals";
import { ACHIEVEMENTS, isEarned } from "../components/achievements";
import "../style/Stats.css";

/** Level, XP bar and the next badge to earn. */
function PlayerHeader({ profile, isSelf }) {
    const next = ACHIEVEMENTS.find((a) => !isEarned(a, profile));
    const percent = Math.max(0, Math.min(100, Number(profile.percent) || 0));
    return (
        <header className="stats-head">
            <Avatar src={profile.profile_image} name={profile.username} className="stats-avatar" />
            <div className="stats-who">
                <h1 className="stats-name">{profile.username}</h1>
                <div className="stats-level">
                    <span>Level {profile.level}</span>
                    <span className="stats-xp" role="progressbar" aria-label="Progress to next level"
                        aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                        <span style={{ width: `${percent}%` }} />
                    </span>
                    <span className="stats-xp-num">{percent}%</span>
                </div>
                {next ? (
                    <p className="stats-next">
                        <img src={next.src} alt="" />
                        <span>Next badge: <b>{next.name}</b> · {next.hint}</span>
                    </p>
                ) : (
                    <p className="stats-next">Every badge earned.</p>
                )}
            </div>
            {!isSelf && (
                <Link to={`/friend_profile/${encodeURIComponent(profile.username)}`} className="stats-link">Profile</Link>
            )}
        </header>
    );
}

function Panel({ title, children, className = "" }) {
    return (
        <section className={`stats-panel ${className}`}>
            <h2>{title}</h2>
            {children}
        </section>
    );
}

export default function Stats() {
    const { username: param } = useParams();
    const { user: me } = useData();
    const isSelf = !param || param === me?.username;
    const username = isSelf ? undefined : param;
    const { data, error, loading } = usePlayerStats(username);
    const [profile, setProfile] = useState(null);

    useEffect(() => {
        let cancelled = false;
        setProfile(null);
        const url = isSelf
            ? `https://${window.location.hostname}/api/user/profile/`
            : `https://${window.location.hostname}/api/friend_profile/${encodeURIComponent(param)}/`;
        api.get(url).then((res) => { if (!cancelled) setProfile(res.data); }).catch(() => {});
        return () => { cancelled = true; };
    }, [isSelf, param]);

    if (error === "not-found") {
        return (
            <div className="stats-page">
                <div className="stats-empty">
                    <h2>Player &ldquo;{param}&rdquo; not found</h2>
                    <Link to="/LeaderBoard" className="stats-cta">Browse the leaderboard</Link>
                </div>
            </div>
        );
    }
    if (error) {
        return (
            <div className="stats-page">
                <div className="stats-empty"><h2>Couldn&rsquo;t load stats.</h2><p>Check your connection and reload the page.</p></div>
            </div>
        );
    }
    if (loading || !profile) return <PageSkeleton />;

    return (
        <div className="stats-page">
            <PlayerHeader profile={profile} isSelf={isSelf} />
            <StatTiles data={data} />

            {data.games === 0 ? (
                <div className="stats-empty">
                    <h2>No matches yet</h2>
                    <p>{isSelf ? "Play a match and your stats will show up here." : `${param} hasn't played a match yet.`}</p>
                    {isSelf && <Link to="/game" className="stats-cta">Play a match</Link>}
                </div>
            ) : (
                <>
                    <section className="stats-panel stats-form-row">
                        <h2>Recent form</h2>
                        <FormStrip form={data.form} me={me?.username} />
                        <span className="stats-note">Newest first</span>
                    </section>
                    <div className="stats-grid">
                        <Panel title="Rating over time">
                            <RatingChart timeline={data.timeline} />
                            {data.games > data.timeline.length && (
                                <p className="stats-note">Last {data.timeline.length} of {data.games} matches.</p>
                            )}
                        </Panel>
                        <Panel title="Top rivals">
                            <Rivals rivals={data.rivals} me={me?.username} />
                        </Panel>
                    </div>
                </>
            )}

            {isSelf && <TournamentHistory />}
        </div>
    );
}
