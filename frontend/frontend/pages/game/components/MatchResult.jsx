import { useEffect, useRef } from "react";
import Avatar from "../../../components/Avatar";
import { championBadge } from "../../../components/achievements";
import { signed } from "../../../components/stats/usePlayerStats";
import "./MatchResult.css";

// "WINNER IS PLAYER 2" -> "Player 2", "The Winner Is: sam" -> "sam"
function nameFromText(text) {
    const t = String(text || "");
    const player = t.match(/PLAYER\s*(\d)/i);
    if (player) return `Player ${player[1]}`;
    const after = t.split(":").slice(1).join(":").trim();
    return after || "Winner";
}

/**
 * End-of-match card shown over the table.
 *  outcome   "win" | "lose" (from the viewer's side), or "neutral" for a cancelled match
 *  obj       the viewer's profile, or null for local / tournament matches
 *  score     optional [viewer or player 1, opponent or player 2]
 *  rating    optional { rating, delta }: the viewer's new rating after a ranked match
 *  kicker, title, note, duration: optional overrides
 *  actions   optional [{ label, onClick, primary, disabled }]: shown instead of the auto-return countdown
 */
export default function MatchResult({ outcome = "win", obj, text, score, rating, kicker, title, note, duration = 3000, actions }) {
    const firstAction = useRef(null);
    const hasActions = Array.isArray(actions) && actions.length > 0;
    useEffect(() => { firstAction.current?.focus(); }, [hasActions]);

    const shared = obj == null; // local or tournament: nobody is "you"
    const name = shared ? nameFromText(text) : obj.username;
    const heading = title || (shared ? "Winner" : outcome === "win" ? "Victory" : "Defeat");
    const lead = kicker || (shared ? "Match over" : outcome === "win" ? "You won the match" : "You lost the match");
    const isWin = shared || outcome === "win";
    const tone = outcome === "neutral" ? "is-neutral" : isWin ? "is-win" : "is-lose";

    return (
        <section className={`match-result ${tone}`} role="alertdialog" aria-live="assertive"
            aria-label={`${heading}: ${name}`}>
            <p className="mr-kicker">{lead}</p>

            <div className="mr-avatar">
                {isWin && outcome !== "neutral" && <img className="mr-badge" src={championBadge} alt="" aria-hidden="true" />}
                <Avatar src={shared ? undefined : obj.profile_image} name={name} />
            </div>

            <h2 className="mr-title">{heading}</h2>
            <p className="mr-name">{name}</p>

            {Array.isArray(score) && score.length === 2 && (
                <div className="mr-score" aria-label={`Final score ${score[0]} to ${score[1]}`}>
                    <span className="mr-score-a">{score[0]}</span>
                    <span className="mr-score-sep" aria-hidden="true">:</span>
                    <span className="mr-score-b">{score[1]}</span>
                </div>
            )}

            {rating && rating.delta != null && (
                <p className="mr-rating">
                    Rating <strong>{rating.rating}</strong>
                    <span className={`mr-delta ${rating.delta > 0 ? "is-up" : rating.delta < 0 ? "is-down" : ""}`}>
                        {signed(rating.delta)}
                    </span>
                </p>
            )}

            {hasActions ? (
                <>
                    {note && <p className="mr-note">{note}</p>}
                    <div className="mr-actions">
                        {actions.map(({ label, onClick, primary, disabled }, i) => (
                            <button key={i} type="button" ref={i === 0 ? firstAction : undefined} disabled={disabled}
                                className={`mr-action${primary ? " is-primary" : ""}`} onClick={onClick}>
                                {label}
                            </button>
                        ))}
                    </div>
                </>
            ) : (
                <>
                    <div className="mr-timer" aria-hidden="true">
                        <span style={{ animationDuration: `${duration}ms` }} />
                    </div>
                    <p className="mr-note">{note || "Back to the game menu in a moment…"}</p>
                </>
            )}
        </section>
    );
}
