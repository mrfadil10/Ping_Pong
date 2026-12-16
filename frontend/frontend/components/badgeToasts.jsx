import { toast } from "react-toastify";
import { ACHIEVEMENTS, isEarned } from "./achievements";
import "../style/BadgeToast.css";

// Toast each badge the player earned since this browser last looked.
// The first time on a browser only records the current badges, so nothing old pops up.
export function announceNewBadges(profile) {
    if (!profile?.username) return;
    const key = `seen_badges:${profile.username}`;
    const earned = ACHIEVEMENTS.filter((badge) => isEarned(badge, profile)).map((badge) => badge.key);
    let seen = null;
    try { seen = JSON.parse(localStorage.getItem(key)); } catch { seen = null; }
    localStorage.setItem(key, JSON.stringify(earned));
    if (!Array.isArray(seen)) return;

    ACHIEVEMENTS.filter((badge) => earned.includes(badge.key) && !seen.includes(badge.key)).forEach((badge) => {
        toast(
            <div className="badge-toast__body">
                <img src={badge.src} alt="" aria-hidden="true" />
                <div>
                    <p className="badge-toast__kicker">Achievement unlocked</p>
                    <p className="badge-toast__name">{badge.name}</p>
                    <p className="badge-toast__hint">{badge.hint}</p>
                </div>
            </div>,
            { icon: false, className: "badge-toast", autoClose: 5000, toastId: `badge-${profile.username}-${badge.key}` },
        );
    });
}
