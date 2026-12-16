import { Link } from "react-router-dom";
import usePlayerStats from "./usePlayerStats";
import StatTiles from "./StatTiles";
import FormStrip from "./FormStrip";
import "../../style/Stats.css";

/** A player's key numbers and recent form, with a link to their full Stats page. */
export default function StatsSnapshot({ username, me }) {
    const { data, error, loading } = usePlayerStats(username);

    return (
        <section className="stats-snapshot" aria-busy={loading}>
            <div className="snapshot-head">
                <h2>Stats</h2>
                <Link to={`/Stats/${encodeURIComponent(username)}`} className="snapshot-more">Full stats →</Link>
            </div>
            {loading && <p className="stats-note">Loading…</p>}
            {error && <p className="stats-note">Couldn&rsquo;t load stats.</p>}
            {data && (
                <>
                    <StatTiles data={data} compact />
                    {data.form.length > 0 && (
                        <div className="snapshot-form">
                            <span className="snapshot-label">Last {data.form.length}</span>
                            <FormStrip form={data.form} me={me} />
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
