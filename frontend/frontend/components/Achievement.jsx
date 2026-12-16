import React from "react";
import "../style/Achievement.css";
import { ACHIEVEMENTS, unlockedCount, isEarned } from "./achievements";

// Shows every badge: earned ones lit, the rest dimmed with how to unlock them.
export function BadgeGrid({ profile, compact = false }) {
    return (
        <ul className={`badge-grid${compact ? " is-compact" : ""}`}>
            {ACHIEVEMENTS.map((a) => {
                const earned = isEarned(a, profile);
                return (
                    <li key={a.key} className={`badge${earned ? "" : " is-locked"}`}
                        title={earned ? `${a.name}: unlocked` : `${a.name}: ${a.hint}`}>
                        <img src={a.src} alt="" />
                        <span className="badge-name">
                            {!earned && (
                                <svg className="badge-lock" viewBox="0 0 10 11" aria-hidden="true">
                                    <path d="M2.5 5V3.5a2.5 2.5 0 0 1 5 0V5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                                    <rect x="1" y="5" width="8" height="6" rx="1" fill="currentColor" />
                                </svg>
                            )}
                            {a.name}
                        </span>
                        <span className="visually-hidden">{earned ? "unlocked" : `locked. ${a.hint}`}</span>
                    </li>
                );
            })}
        </ul>
    );
}

function Achievement({ profile }) {
    return (
        <div className="achievement">
            <div className="achievement-head">
                <div className="titles">Achievements</div>
                <span className="badge-count">{unlockedCount(profile)} / {ACHIEVEMENTS.length}</span>
            </div>
            <BadgeGrid profile={profile} />
        </div>
    );
}

export default Achievement;
