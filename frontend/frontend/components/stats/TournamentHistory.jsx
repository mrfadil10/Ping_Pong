import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../../api";
import { shortDate } from "./usePlayerStats";

// The signed-in player's finished one-keyboard tournaments. They are kept apart from
// ranked stats: the eight names are typed in, not accounts.
export default function TournamentHistory() {
    const [data, setData] = useState(null);
    const { hash } = useLocation();

    useEffect(() => {
        let cancelled = false;
        api.get("/tournaments/")
            .then((res) => { if (!cancelled) setData(res.data); })
            .catch(() => { if (!cancelled) setData({ total: 0, results: [], failed: true }); });
        return () => { cancelled = true; };
    }, []);

    // Arriving from the champion screen ("See it in Stats") lands on this panel.
    useEffect(() => {
        if (data && hash === "#tournaments") document.getElementById("tournaments")?.scrollIntoView({ block: "start" });
    }, [data, hash]);

    if (!data) return null;

    return (
        <section className="stats-panel stats-tournaments" id="tournaments" aria-labelledby="stats-tn-title">
            <div className="stats-tn-head">
                <h2 id="stats-tn-title">Tournaments hosted</h2>
                <Link to="/tournament" className="stats-tn-new">New tournament</Link>
            </div>
            {data.failed && <p className="stats-note">Couldn’t load your tournaments.</p>}
            {!data.failed && data.total === 0 && (
                <p className="stats-note">
                    Eight players, one keyboard. Finished tournaments show up here. They don’t affect anyone’s rating.
                </p>
            )}
            {data.total > 0 && (
                <>
                    <ul className="stats-tn-list">
                        {data.results.map((t) => {
                            const final = t.matches[6];
                            const runnerUp = final.winner === "a" ? final.b : final.a;
                            return (
                                <li key={t.id}>
                                    <span className="stats-tn-champ">🏆 {t.champion}</span>
                                    <span className="stats-tn-final">
                                        beat {runnerUp} {Math.max(...final.score)}–{Math.min(...final.score)} in the final
                                    </span>
                                    <span className="stats-tn-meta">First to {t.goal} · {shortDate(t.created_at)}</span>
                                </li>
                            );
                        })}
                    </ul>
                    {data.total > data.results.length && (
                        <p className="stats-note">Latest {data.results.length} of {data.total}. All of them are in your data download.</p>
                    )}
                </>
            )}
        </section>
    );
}
