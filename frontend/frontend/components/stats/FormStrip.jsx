import { Link } from "react-router-dom";
import { shortDate } from "./usePlayerStats";

/** Last results, newest first, as W/L chips. Each chip links to the opponent. */
export default function FormStrip({ form, me }) {
    if (!form?.length) return null;
    return (
        <ol className="form-strip" aria-label="Recent results, newest first">
            {form.map((m) => {
                const label = `${m.won ? "Win" : "Loss"} ${m.score}–${m.opponent_score} vs ${m.opponent}, ${shortDate(m.date)}`;
                return (
                    <li key={m.id}>
                        <Link
                            to={m.opponent === me ? "/Profil" : `/friend_profile/${encodeURIComponent(m.opponent)}`}
                            className={`form-chip ${m.won ? "is-win" : "is-loss"}`}
                            title={label}
                            aria-label={label}
                        >
                            {m.won ? "W" : "L"}
                        </Link>
                    </li>
                );
            })}
        </ol>
    );
}
