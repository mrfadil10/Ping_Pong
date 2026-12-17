// An eight-player knockout bracket, kept as plain data so it can be saved and resumed.
//
//   matches 0-3  quarter-finals   players 0v1, 2v3, 4v5, 6v7
//   matches 4-5  semi-finals      winners of 0v1 and 2v3
//   match   6    final            winners of 4v5
//
// Each match: { a, b, winner: null | "a" | "b", score: null | [aGoals, bGoals] }.

export const SIZE = 8;
export const NAME_MAX = 15;
export const GOALS = [5, 7, 9];
const STORAGE_KEY = "pp_tournament";

const FEEDS = { 4: [0, 1], 5: [2, 3], 6: [4, 5] };   // which earlier matches send their winners here

export function roundOf(index) {
    if (index < 4) return { key: "qf", name: "Quarter-final", number: index + 1, of: 4 };
    if (index < 6) return { key: "sf", name: "Semi-final", number: index - 3, of: 2 };
    return { key: "final", name: "Final", number: 1, of: 1 };
}

export function matchTitle(index) {
    const r = roundOf(index);
    return r.of > 1 ? `${r.name} ${r.number} of ${r.of}` : r.name;
}

export function shuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

/** Problems with the typed names, one message per slot (null when the slot is fine). */
export function nameProblems(names) {
    const seen = new Map();
    names.forEach((n, i) => {
        const key = n.trim().toLowerCase();
        if (key) seen.set(key, [...(seen.get(key) || []), i]);
    });
    return names.map((n) => {
        const name = n.trim();
        if (!name) return "Enter a name";
        if (name.length > NAME_MAX) return `At most ${NAME_MAX} characters`;
        if (seen.get(name.toLowerCase()).length > 1) return "Two players have this name";
        return null;
    });
}

export function createTournament(names, { goal, table, seeded = false }) {
    const players = (seeded ? names : shuffle(names)).map((n) => n.trim());
    const matches = Array.from({ length: 7 }, (_, i) => ({
        a: i < 4 ? players[2 * i] : null,
        b: i < 4 ? players[2 * i + 1] : null,
        winner: null,
        score: null,
    }));
    return { players, matches, goal, table, startedAt: new Date().toISOString(), savedId: null };
}

export const winnerName = (m) => (m.winner ? m[m.winner] : null);

/** Index of the next match to play, or -1 when the tournament is over. */
export function currentIndex(t) {
    return t.matches.findIndex((m) => !m.winner);
}

export function champion(t) {
    return winnerName(t.matches[6]);
}

/** A new tournament with match `index` decided; winners move on to the next round. */
export function recordResult(t, index, winner, score) {
    const matches = t.matches.map((m) => ({ ...m }));
    matches[index] = { ...matches[index], winner, score };
    for (const [to, [from1, from2]] of Object.entries(FEEDS)) {
        matches[to].a = winnerName(matches[from1]);
        matches[to].b = winnerName(matches[from2]);
    }
    return { ...t, matches };
}

/** Each player's finishing place: Champion, Runner-up, Semi-finalist, Quarter-finalist. */
export function standings(t) {
    const out = [];
    const final = t.matches[6];
    if (!final.winner) return out;
    out.push({ name: winnerName(final), place: "Champion" });
    out.push({ name: final.winner === "a" ? final.b : final.a, place: "Runner-up" });
    [4, 5].forEach((i) => {
        const m = t.matches[i];
        out.push({ name: m.winner === "a" ? m.b : m.a, place: "Semi-finalist" });
    });
    [0, 1, 2, 3].forEach((i) => {
        const m = t.matches[i];
        out.push({ name: m.winner === "a" ? m.b : m.a, place: "Quarter-finalist" });
    });
    return out;
}

export function loadTournament() {
    try {
        const t = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
        if (t && Array.isArray(t.players) && t.players.length === SIZE && Array.isArray(t.matches) && t.matches.length === 7) return t;
    } catch {
        // a damaged save is simply dropped
    }
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
}

export function saveTournament(t) {
    if (t) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(t));
    else sessionStorage.removeItem(STORAGE_KEY);
}
