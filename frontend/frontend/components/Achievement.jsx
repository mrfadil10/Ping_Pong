import React from "react";
import "../style/Achievement.css";
import { ACHIEVEMENTS, unlockedCount } from "./achievements";

// Shows every badge: earned ones lit, the rest dimmed with how to unlock them.
export function BadgeGrid({ profile, compact = false }) {
    const unlocked = unlockedCount(profile);
    return (
        <ul className={`badge-grid${compact ? " is-compact" : ""}`}>
            {ACHIEVEMENTS.map((a, i) => {
                const earned = i < unlocked;
                return (
                    <li key={a.key} className={`badge${earned ? "" : " is-locked"}`}
                        title={earned ? `${a.name}: unlocked` : `${a.name}: ${a.hint}`}>
                        <img src={a.src} alt="" />
                        <span className="badge-name">{a.name}</span>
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
