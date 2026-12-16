import rookie from "../assets/badges/rookie.svg";
import firstWin from "../assets/badges/first-win.svg";
import bronze from "../assets/badges/bronze.svg";
import silver from "../assets/badges/silver.svg";
import gold from "../assets/badges/gold.svg";
import elite3 from "../assets/badges/elite-3.svg";
import elite2 from "../assets/badges/elite-2.svg";
import elite1 from "../assets/badges/elite-1.svg";
import champion from "../assets/badges/champion.svg";

// Each badge is earned from the player's wins and level, matching the backend's
// achievements_for() rule, so a badge never disappears once earned.
const byLevel = (n) => (p) => Number(p?.level) >= n;

export const ACHIEVEMENTS = [
    { key: "rookie", name: "Rookie", hint: "Join the arena", src: rookie, earned: () => true },
    { key: "first-win", name: "First Win", hint: "Win your first match", src: firstWin, earned: (p) => Number(p?.wins) >= 1 },
    { key: "bronze", name: "Bronze", hint: "Reach level 2", src: bronze, earned: byLevel(2) },
    { key: "silver", name: "Silver", hint: "Reach level 4", src: silver, earned: byLevel(4) },
    { key: "gold", name: "Gold", hint: "Reach level 6", src: gold, earned: byLevel(6) },
    { key: "elite-3", name: "Elite III", hint: "Reach level 8", src: elite3, earned: byLevel(8) },
    { key: "elite-2", name: "Elite II", hint: "Reach level 10", src: elite2, earned: byLevel(10) },
    { key: "elite-1", name: "Elite I", hint: "Reach level 12", src: elite1, earned: byLevel(12) },
    { key: "champion", name: "Champion", hint: "Reach level 14", src: champion, earned: byLevel(14) },
];

export const isEarned = (badge, profile) => Boolean(badge.earned(profile));

export function unlockedCount(profile) {
    return ACHIEVEMENTS.filter((a) => isEarned(a, profile)).length;
}

export { champion as championBadge };
