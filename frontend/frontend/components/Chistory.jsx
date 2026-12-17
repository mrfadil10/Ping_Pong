import { Link } from "react-router-dom";
import "../style/History.css";
import Avatar from "./Avatar";
import { signed } from "./stats/usePlayerStats";

const UNITS = [
    ["year", 365 * 24 * 3600], ["month", 30 * 24 * 3600], ["week", 7 * 24 * 3600],
    ["day", 24 * 3600], ["hour", 3600], ["minute", 60],
];
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto", style: "short" });

function timeAgo(iso, now = Date.now()) {
    const t = new Date(iso).getTime();
    if (!iso || Number.isNaN(t)) return "";
    const seconds = Math.round((t - now) / 1000);
    for (const [unit, size] of UNITS) {
        if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
    }
    return "just now";
}

function fullDate(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// One match from the profile owner's point of view: outcome, opponent, owner's score first.
// The whole row opens the opponent's profile (or your own, when the opponent is you).
function Chistory({ profile, game, me }) {
    const ownerIsP2 = Boolean(profile?.username && game?.player2 === profile.username);
    const mine = ownerIsP2 ? game?.player2_score : game?.player1_score;
    const theirs = ownerIsP2 ? game?.player1_score : game?.player2_score;
    const opponent = ownerIsP2
        ? { name: game?.player1, image: game?.imagePlayer1 }
        : { name: game?.player2, image: game?.imagePlayer2 };

    const won = game?.winner === profile?.username;
    const delta = ownerIsP2 ? game?.player2_delta : game?.player1_delta;
    const to = opponent.name === me ? "/Profil" : `/friend_profile/${opponent.name}`;
    const when = timeAgo(game?.created_at);

    return (
        <Link
            to={to}
            className={`history ${won ? "victory" : "defeat"}-row`}
            aria-label={`${won ? "Win" : "Loss"} ${mine} to ${theirs} against ${opponent.name}${delta != null ? `, rating ${signed(delta)}` : ""}${when ? `, ${when}` : ""}`}
        >
            <span className="h-chip" aria-hidden="true">{won ? "W" : "L"}</span>
            <span className="h-opponent">
                <Avatar src={opponent.image} name={opponent.name} className="image" />
                <span className="h-name"><span className="h-vs">vs</span> {opponent.name}</span>
            </span>
            <span className="h-score" aria-hidden="true">
                <b>{mine}</b><span className="h-dash">–</span>{theirs}
            </span>
            <span className={`h-delta${delta > 0 ? " is-up" : delta < 0 ? " is-down" : ""}`} aria-hidden="true"
                title="Rating change">{signed(delta)}</span>
            <time className="h-when" dateTime={game?.created_at} title={fullDate(game?.created_at)}>{when}</time>
        </Link>
    );
}

export default Chistory;
