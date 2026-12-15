import rookie from "../assets/badges/rookie.svg";
import firstWin from "../assets/badges/first-win.svg";
import bronze from "../assets/badges/bronze.svg";
import silver from "../assets/badges/silver.svg";
import gold from "../assets/badges/gold.svg";
import elite3 from "../assets/badges/elite-3.svg";
import elite2 from "../assets/badges/elite-2.svg";
import elite1 from "../assets/badges/elite-1.svg";
import champion from "../assets/badges/champion.svg";

// In unlock order. The backend sets `achievements` to 1 on the first win and
// adds one each time an even level is reached, so badge N needs achievements >= N.
export const ACHIEVEMENTS = [
    { key: "rookie", name: "Rookie", hint: "Join the arena", src: rookie },
    { key: "first-win", name: "First Win", hint: "Win your first match", src: firstWin },
    { key: "bronze", name: "Bronze", hint: "Reach level 2", src: bronze },
    { key: "silver", name: "Silver", hint: "Reach level 4", src: silver },
    { key: "gold", name: "Gold", hint: "Reach level 6", src: gold },
    { key: "elite-3", name: "Elite III", hint: "Reach level 8", src: elite3 },
    { key: "elite-2", name: "Elite II", hint: "Reach level 10", src: elite2 },
    { key: "elite-1", name: "Elite I", hint: "Reach level 12", src: elite1 },
    { key: "champion", name: "Champion", hint: "Reach level 14", src: champion },
];

export function unlockedCount(profile) {
    const raw = Number(profile?.achievements);
    const earned = Number.isFinite(raw) ? raw : 0;
    return Math.min(ACHIEVEMENTS.length, Math.max(1, earned + 1));
}

export { champion as championBadge };
