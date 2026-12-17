import { placementText, streakText } from "./usePlayerStats";

/** The headline numbers, computed from match history. */
export default function StatTiles({ data, compact = false }) {
    const rate = data.win_rate;
    const tiles = [
        {
            key: "rating",
            label: "Rating",
            value: data.rating ?? "–",
            sub: data.ranked ? `Rank #${data.rank}` : `Unranked · ${placementText(data.placement_left)}`,
            tone: data.ranked ? "rating" : "",
        },
    ];
    if (!compact) tiles.push({ key: "games", label: "Games", value: data.games });
    tiles.push(
        { key: "rate", label: "Win rate", value: rate == null ? "–" : `${Math.round(rate)}%`, sub: data.games ? `${data.wins} W · ${data.losses} L` : "No games yet" },
        { key: "streak", label: "Current streak", value: streakText(data.current_streak), tone: data.current_streak?.type === "W" ? "win" : data.current_streak ? "loss" : "" },
        { key: "best", label: "Best win streak", value: data.best_win_streak },
    );
    if (!compact) {
        tiles.push({
            key: "points",
            label: "Points",
            value: data.games ? `${data.points_for}–${data.points_against}` : "–",
            sub: data.avg_margin == null ? "" : `${data.avg_margin > 0 ? "+" : ""}${data.avg_margin} per game`,
        });
    }
    return (
        <dl className={`stat-tiles${compact ? " is-compact" : ""}`}>
            {tiles.map((t) => (
                <div key={t.key} className={`stat-tile${t.tone ? ` is-${t.tone}` : ""}`}>
                    <dt>{t.label}</dt>
                    <dd>
                        <span className="stat-value">{t.value}</span>
                        {t.sub && <span className="stat-sub">{t.sub}</span>}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
