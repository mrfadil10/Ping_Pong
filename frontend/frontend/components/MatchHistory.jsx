import { useEffect, useState } from "react";
import api from "../api";
import Chistory from "./Chistory";
import "../style/MatchHistory.css";

const PAGE_SIZE = 10;

async function fetchPage(owner, page, vs) {
    const params = { username: owner, page, page_size: PAGE_SIZE };
    if (vs) params.vs = vs;
    const res = await api.get(`https://${window.location.hostname}/api/gameresults/`, { params });
    return res.data;
}

/**
 * Match history of `profile`, newest first, loaded a page at a time.
 * `me`: the signed-in username. On someone else's profile this adds the head-to-head
 * record and an "Against you" filter.
 */
export default function MatchHistory({ profile, me }) {
    const owner = profile?.username;
    const canCompare = Boolean(me && owner && me !== owner);
    const [onlyVsMe, setOnlyVsMe] = useState(false);
    const [items, setItems] = useState([]);
    const [info, setInfo] = useState(null);       // { page, pages, total, wins, losses }
    const [headToHead, setHeadToHead] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // First page whenever the profile or the filter changes.
    useEffect(() => {
        if (!owner) return undefined;
        let cancelled = false;
        setItems([]);
        setInfo(null);
        setError(null);
        setLoading(true);
        fetchPage(owner, 1, onlyVsMe ? me : null)
            .then((data) => {
                if (cancelled) return;
                setItems(data.results || []);
                setInfo(data);
            })
            .catch(() => { if (!cancelled) setError("Couldn't load the match history."); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [owner, onlyVsMe, me]);

    // Head-to-head record (only the totals are needed).
    useEffect(() => {
        if (!canCompare) { setHeadToHead(null); return undefined; }
        let cancelled = false;
        api.get(`https://${window.location.hostname}/api/gameresults/`, { params: { username: owner, vs: me, page_size: 1 } })
            .then((res) => { if (!cancelled) setHeadToHead(res.data); })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [owner, me, canCompare]);

    const loadMore = async () => {
        if (!info || info.page >= info.pages || loading) return;
        setLoading(true);
        try {
            const data = await fetchPage(owner, info.page + 1, onlyVsMe ? me : null);
            setItems((prev) => [...prev, ...(data.results || [])]);
            setInfo(data);
        } catch {
            setError("Couldn't load more matches.");
        } finally {
            setLoading(false);
        }
    };

    const emptyText = onlyVsMe ? `You haven't played ${owner} yet.` : "No game history found.";

    return (
        <>
            <div className="histo">
                <div className="title">History</div>
                <div className="mh-bar">
                    {info && info.total > 0 && !onlyVsMe && (
                        <p className="mh-record">
                            {info.total} {info.total === 1 ? "match" : "matches"}
                            <span className="mh-dot" aria-hidden="true">·</span>
                            <span className="mh-w">{info.wins} W</span>
                            <span className="mh-l">{info.losses} L</span>
                        </p>
                    )}
                    {canCompare && headToHead && headToHead.total > 0 && (
                        <p className="mh-h2h" aria-label={`Head to head: you ${headToHead.losses}, ${owner} ${headToHead.wins}`}>
                            Head-to-head
                            <span className="mh-w">You {headToHead.losses}</span>
                            <span className="mh-sep">–</span>
                            <span className="mh-l">{headToHead.wins} {owner}</span>
                        </p>
                    )}
                    {canCompare && (
                        <div className="mh-filter" role="radiogroup" aria-label="Which matches">
                            <button type="button" role="radio" aria-checked={!onlyVsMe} onClick={() => setOnlyVsMe(false)}>All</button>
                            <button type="button" role="radio" aria-checked={onlyVsMe} onClick={() => setOnlyVsMe(true)}>Against you</button>
                        </div>
                    )}
                </div>
            </div>
            <div className="histo_all" aria-busy={loading}>
                {items.map((game) => (
                    <Chistory key={game.id} profile={profile} game={game} me={me} />
                ))}
                {!loading && items.length === 0 && <p className="histo_empty">{error || emptyText}</p>}
                {items.length > 0 && error && <p className="mh-error">{error}</p>}
                {info && info.page < info.pages && (
                    <button type="button" className="mh-more" onClick={loadMore} disabled={loading}>
                        {loading ? "Loading…" : `Load more (${info.total - items.length} left)`}
                    </button>
                )}
                {loading && items.length === 0 && <p className="histo_empty">Loading…</p>}
            </div>
        </>
    );
}
