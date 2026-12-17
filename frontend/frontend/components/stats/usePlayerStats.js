import { useEffect, useState } from "react";
import api from "../../api";

/** Stats-page data for `username` (yours when empty): { data, error, loading }. */
export default function usePlayerStats(username) {
    const [state, setState] = useState({ data: null, error: null, loading: true });

    useEffect(() => {
        let cancelled = false;
        setState({ data: null, error: null, loading: true });
        const params = username ? { username } : {};
        api.get(`https://${window.location.hostname}/api/stats/`, { params })
            .then((res) => { if (!cancelled) setState({ data: res.data, error: null, loading: false }); })
            .catch((err) => {
                if (cancelled) return;
                const notFound = err?.response?.status === 404;
                setState({ data: null, error: notFound ? "not-found" : "failed", loading: false });
            });
        return () => { cancelled = true; };
    }, [username]);

    return state;
}

export function streakText(streak) {
    if (!streak) return "–";
    return `${streak.count} ${streak.type === "W" ? (streak.count === 1 ? "win" : "wins") : (streak.count === 1 ? "loss" : "losses")}`;
}

export function shortDate(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** "2 more matches to get ranked" for a player still in placement. */
export function placementText(left) {
    if (!left) return "ranked after this match";
    return `${left} more ${left === 1 ? "match" : "matches"} to get ranked`;
}

/** "+18" / "−7" for a rating change. */
export function signed(n) {
    if (n == null) return "";
    return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "±0";
}
