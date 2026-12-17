import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../../../api";
import { useData } from "../../../../DatasContext";
import LocalMatch from "../../components/LocalMatch";
import MatchResult from "../../components/MatchResult";
import championBadge from "../../../../assets/badges/champion.svg";
import {
    GOALS, NAME_MAX, SIZE, champion, createTournament, currentIndex, loadTournament, matchTitle,
    nameProblems, recordResult, roundOf, saveTournament, standings, winnerName,
} from "./bracket";
import "../../GameCss/Tournament.css";

const NAMES_KEY = "pp_tournament_names";
const TABLES = [
    { value: "black", label: "Black" },
    { value: "white", label: "White" },
    { value: "#300863", label: "Purple" },
];

function savedNames(fallbackFirst) {
    try {
        const names = JSON.parse(sessionStorage.getItem(NAMES_KEY));
        if (Array.isArray(names) && names.length === SIZE) return names.map(String);
    } catch {
        // ignore a damaged list
    }
    return [fallbackFirst || "", ...Array(SIZE - 1).fill("")];
}

/* ---------------------------------------------------------------- setup */

function Setup({ onStart, defaultGoal, defaultTable, me }) {
    const navigate = useNavigate();
    const [names, setNames] = useState(() => savedNames(me));
    const [goal, setGoal] = useState(GOALS.includes(defaultGoal) ? defaultGoal : 5);
    const [table, setTable] = useState(defaultTable || "black");
    const [shuffled, setShuffled] = useState(true);
    const [tried, setTried] = useState(false);
    const [touched, setTouched] = useState(() => new Set());
    const firstInput = useRef(null);

    // The signed-in player's name arrives after the first render on a fresh load.
    useEffect(() => {
        if (me) setNames((n) => (n.every((x) => !x) ? [me, ...n.slice(1)] : n));
    }, [me]);
    useEffect(() => { firstInput.current?.focus(); }, []);

    const problems = nameProblems(names);
    const filled = names.filter((n) => n.trim()).length;

    const setName = (i, value) => setNames((n) => n.map((x, j) => (j === i ? value : x)));

    const start = (e) => {
        e.preventDefault();
        setTried(true);
        const first = problems.findIndex(Boolean);
        if (first >= 0) {
            document.getElementById(`tn-name-${first}`)?.focus();
            return;
        }
        sessionStorage.setItem(NAMES_KEY, JSON.stringify(names.map((n) => n.trim())));
        onStart(createTournament(names, { goal, table, seeded: !shuffled }));
    };

    return (
        <form className="tn-panel tn-setup" onSubmit={start} noValidate>
            <header className="tn-head">
                <p className="tn-kicker">One keyboard · 8 players</p>
                <h1 className="tn-title">New tournament</h1>
                <p className="tn-sub">Single elimination: four quarter-finals, two semi-finals and a final.</p>
                <p className="tn-keys tn-keys-center">
                    Left player <kbd>W</kbd> <kbd>S</kbd> · Right player <kbd>↑</kbd> <kbd>↓</kbd> · Pause <kbd>P</kbd>
                </p>
            </header>

            <fieldset className="tn-fieldset">
                <legend className="tn-label">Players <span className="tn-count">{filled}/{SIZE}</span></legend>
                <ol className="tn-names">
                    {names.map((name, i) => {
                        const show = (tried || touched.has(i)) && problems[i];
                        return (
                            <li key={i} className={show ? "has-error" : ""}>
                                <span className="tn-seed" aria-hidden="true">{i + 1}</span>
                                <input
                                    id={`tn-name-${i}`}
                                    ref={i === 0 ? firstInput : undefined}
                                    type="text"
                                    value={name}
                                    maxLength={NAME_MAX + 5}
                                    autoComplete="off"
                                    placeholder={`Player ${i + 1}`}
                                    aria-label={`Player ${i + 1} name`}
                                    aria-invalid={show ? "true" : undefined}
                                    aria-describedby={show ? `tn-err-${i}` : undefined}
                                    onChange={(e) => setName(i, e.target.value)}
                                    onBlur={() => setTouched((t) => new Set(t).add(i))}
                                />
                                {show && <span id={`tn-err-${i}`} className="tn-error">{problems[i]}</span>}
                            </li>
                        );
                    })}
                </ol>
                <div className="tn-row">
                    <label className="tn-check">
                        <input type="checkbox" checked={shuffled} onChange={(e) => setShuffled(e.target.checked)} />
                        Shuffle the bracket
                    </label>
                    <span className="tn-hint">
                        {shuffled ? "Pairs are drawn at random." : "Players meet in the order listed: 1 v 2, 3 v 4…"}
                    </span>
                    <button type="button" className="tn-link" onClick={() => { setNames(Array(SIZE).fill("")); setTried(false); setTouched(new Set()); }}>
                        Clear names
                    </button>
                </div>
            </fieldset>

            <div className="tn-options">
                <div className="tn-option" role="radiogroup" aria-label="Goals to win a match">
                    <span className="tn-label">First to</span>
                    <div className="tn-segment">
                        {GOALS.map((n) => (
                            <button key={n} type="button" role="radio" aria-checked={goal === n}
                                className={goal === n ? "is-active" : ""} onClick={() => setGoal(n)}>{n}</button>
                        ))}
                    </div>
                </div>
                <div className="tn-option" role="radiogroup" aria-label="Table color">
                    <span className="tn-label">Table</span>
                    <div className="tn-segment">
                        {TABLES.map((t) => (
                            <button key={t.value} type="button" role="radio" aria-checked={table === t.value}
                                className={table === t.value ? "is-active" : ""} onClick={() => setTable(t.value)}>
                                <span className={`tn-swatch is-${t.label.toLowerCase()}`} aria-hidden="true" />{t.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {tried && problems.some(Boolean) && (
                <p className="tn-form-error" role="alert">Fix the highlighted names to start.</p>
            )}
            <div className="tn-actions">
                <button type="submit" className="tn-btn tn-btn-primary">Start tournament</button>
                <button type="button" className="tn-btn tn-btn-ghost" onClick={() => navigate("/game")}>Game menu</button>
            </div>
        </form>
    );
}

/* ---------------------------------------------------------------- bracket */

const PLACEHOLDER = { 4: ["Winner QF 1", "Winner QF 2"], 5: ["Winner QF 3", "Winner QF 4"], 6: ["Winner SF 1", "Winner SF 2"] };

function MatchCard({ match, index, current }) {
    const r = roundOf(index);
    const label = r.key === "final" ? "Final" : `${r.key === "qf" ? "QF" : "SF"} ${r.number}`;
    const side = (key, i) => {
        const name = match[key];
        const won = match.winner === key;
        const lost = match.winner && !won;
        return (
            <div className={`tn-side${won ? " is-won" : ""}${lost ? " is-lost" : ""}${name ? "" : " is-tbd"}`}>
                <span className="tn-side-name">{name || PLACEHOLDER[index]?.[i]}</span>
                <span className="tn-side-score">{match.score ? match.score[i] : ""}</span>
            </div>
        );
    };
    return (
        <div className={`tn-match${current ? " is-current" : ""}${match.winner ? " is-done" : ""}`}
            aria-label={`${matchTitle(index)}: ${match.a || "to be decided"} versus ${match.b || "to be decided"}${match.winner ? `, won by ${winnerName(match)} ${Math.max(...match.score)} to ${Math.min(...match.score)}` : ""}`}>
            <span className="tn-match-label">{label}{current && <em> · Up next</em>}</span>
            {side("a", 0)}
            {side("b", 1)}
        </div>
    );
}

function BracketGrid({ t, current }) {
    const columns = [
        { title: "Quarter-finals", indexes: [0, 1, 2, 3] },
        { title: "Semi-finals", indexes: [4, 5] },
        { title: "Final", indexes: [6] },
    ];
    const champ = champion(t);
    return (
        <div className="tn-bracket">
            {columns.map((col) => (
                <section key={col.title} className="tn-col" aria-label={col.title}>
                    <h2 className="tn-col-title">{col.title}</h2>
                    <div className="tn-col-matches">
                        {col.indexes.map((i) => <MatchCard key={i} index={i} match={t.matches[i]} current={i === current} />)}
                    </div>
                </section>
            ))}
            <section className="tn-col tn-col-champ" aria-label="Champion">
                <h2 className="tn-col-title">Champion</h2>
                <div className="tn-col-matches">
                    <div className={`tn-champ-slot${champ ? " is-set" : ""}`}>
                        <img src={championBadge} alt="" aria-hidden="true" />
                        <span>{champ || "?"}</span>
                    </div>
                </div>
            </section>
        </div>
    );
}

function Bracket({ t, onPlay, onAbandon }) {
    const index = currentIndex(t);
    const m = t.matches[index];
    return (
        <div className="tn-panel tn-wide">
            <header className="tn-bar">
                <div>
                    <p className="tn-kicker">Tournament · first to {t.goal}</p>
                    <h1 className="tn-title">Bracket</h1>
                </div>
                <p className="tn-progress" aria-label={`Match ${index + 1} of 7`}>
                    <strong>{index + 1}</strong>/7
                    <span className="tn-progress-bar" aria-hidden="true"><span style={{ width: `${(index / 7) * 100}%` }} /></span>
                </p>
            </header>

            <section className="tn-next" aria-labelledby="tn-next-title">
                <div>
                    <p className="tn-kicker" id="tn-next-title">Up next · {matchTitle(index)}</p>
                    <p className="tn-versus">
                        <span className="is-left">{m.a}</span>
                        <span className="tn-vs" aria-label="versus">VS</span>
                        <span className="is-right">{m.b}</span>
                    </p>
                    <p className="tn-keys">
                        {m.a}: <kbd>W</kbd> <kbd>S</kbd> · {m.b}: <kbd>↑</kbd> <kbd>↓</kbd> · Pause: <kbd>P</kbd>
                    </p>
                </div>
                <button type="button" className="tn-btn tn-btn-primary" onClick={onPlay} autoFocus>Play match</button>
            </section>

            <BracketGrid t={t} current={index} />

            <div className="tn-actions tn-actions-end">
                <Link to="/game" className="tn-btn tn-btn-ghost">Game menu</Link>
                <button type="button" className="tn-btn tn-btn-danger" onClick={onAbandon}>Abandon tournament</button>
            </div>
            <p className="tn-note">Progress is kept in this tab, so you can leave and come back from the game menu.</p>
        </div>
    );
}

/* ---------------------------------------------------------------- champion */

function useSaveTournament(t, setT) {
    const [state, setState] = useState(t?.savedId ? "saved" : "idle");
    const save = () => {
        if (!t || t.savedId || state === "saving") return;
        setState("saving");
        api.post("/tournaments/", { goal: t.goal, players: t.players, matches: t.matches })
            .then((res) => { setT({ ...t, savedId: res.data.id }); setState("saved"); })
            .catch(() => setState("error"));
    };
    return [state, save];
}

function Champion({ t, setT, onAgain, onDone }) {
    const [saveState, save] = useSaveTournament(t, setT);
    const saved = useRef(false);
    useEffect(() => {
        if (!saved.current) { saved.current = true; save(); }
    });   // once, after the final

    const final = t.matches[6];
    const table = useMemo(() => standings(t), [t]);
    return (
        <div className="tn-panel tn-wide">
            <section className="tn-winner" aria-labelledby="tn-winner-name">
                <img src={championBadge} alt="" aria-hidden="true" />
                <p className="tn-kicker">Tournament champion</p>
                <h1 id="tn-winner-name" className="tn-champ-name">{champion(t)}</h1>
                <p className="tn-sub">
                    Won the final {Math.max(...final.score)}–{Math.min(...final.score)} against {final.winner === "a" ? final.b : final.a}.
                </p>
                <p className={`tn-save is-${saveState}`} role="status">
                    {saveState === "saving" && "Saving to your tournament history…"}
                    {saveState === "saved" && <>Saved to your tournament history. <Link to="/Stats#tournaments">See it in Stats</Link></>}
                    {saveState === "error" && <>Couldn’t save this tournament. <button type="button" className="tn-link" onClick={save}>Try again</button></>}
                </p>
            </section>

            <div className="tn-champ-grid">
                <section aria-labelledby="tn-standings">
                    <h2 id="tn-standings" className="tn-label">Final standings</h2>
                    <ol className="tn-standings">
                        {table.map((row) => (
                            <li key={row.name} className={`is-${row.place.toLowerCase().replace(/[^a-z]/g, "")}`}>
                                <span className="tn-standings-name">{row.name}</span>
                                <span className="tn-standings-place">{row.place}</span>
                            </li>
                        ))}
                    </ol>
                </section>
                <BracketGrid t={t} current={-1} />
            </div>

            <div className="tn-actions">
                <button type="button" className="tn-btn tn-btn-primary" onClick={onAgain}>New tournament, same players</button>
                <button type="button" className="tn-btn tn-btn-ghost" onClick={onDone}>Game menu</button>
            </div>
        </div>
    );
}

/* ---------------------------------------------------------------- page */

export default function TournamentPage() {
    const navigate = useNavigate();
    const { user, color, round } = useData();
    const [t, setTState] = useState(loadTournament);
    const [view, setView] = useState("bracket");          // bracket | match | result
    const [lastResult, setLastResult] = useState(null);   // { index, winner, score }
    const [matchKey, setMatchKey] = useState(0);

    const setT = (next) => { saveTournament(next); setTState(next); };

    const index = t ? currentIndex(t) : -1;

    const abandon = () => {
        if (!window.confirm("Abandon this tournament? The bracket and results so far will be lost.")) return;
        setT(null);
        setView("bracket");
    };

    const finishMatch = ({ winner, score }) => {
        const side = winner === 1 ? "a" : "b";
        setLastResult({ index, winner: t.matches[index][side], score });
        setT(recordResult(t, index, side, score));
        setView("result");
    };

    const newWithSamePlayers = () => {
        sessionStorage.setItem("pp_tournament_names", JSON.stringify(t.players));
        setT(null);
        setView("bracket");
    };

    const done = () => { setT(null); navigate("/game"); };

    if (!t) {
        return (
            <div className="tn-page">
                <Setup
                    me={user?.username}
                    defaultGoal={round}
                    defaultTable={color}
                    onStart={(fresh) => { setT(fresh); setView("bracket"); toast.success("Bracket drawn. Good luck!"); }}
                />
            </div>
        );
    }

    if (view === "match" && index >= 0) {
        const m = t.matches[index];
        return (
            <div className="pong-game-container tn-match-page">
                <p className="tn-match-title">
                    <span>{matchTitle(index)}</span>
                    <button type="button" className="tn-link" onClick={() => setView("bracket")}>Back to bracket</button>
                </p>
                <LocalMatch
                    key={`${index}-${matchKey}`}
                    mode="local"
                    goal={t.goal}
                    table={t.table || "black"}
                    left={{ name: m.a }}
                    right={{ name: m.b }}
                    leave={false}
                    onEnd={finishMatch}
                />
            </div>
        );
    }

    if (view === "result" && lastResult) {
        const over = index < 0;
        const nextTitle = over ? null : matchTitle(index);
        return (
            <div className="pong-game-container">
                <div className="winlose">
                    <MatchResult
                        outcome="win"
                        obj={null}
                        text={`The Winner Is: ${lastResult.winner}`}
                        title={over ? "Champion" : "Winner"}
                        kicker={`${matchTitle(lastResult.index)} · match ${lastResult.index + 1} of 7`}
                        score={lastResult.score}
                        note={over ? "That was the final." : `Next: ${nextTitle}, ${t.matches[index].a} vs ${t.matches[index].b}.`}
                        actions={over
                            ? [{ label: "See the champion", primary: true, onClick: () => setView("bracket") }]
                            : [
                                { label: "Play next match", primary: true, onClick: () => { setMatchKey((k) => k + 1); setView("match"); } },
                                { label: "Bracket", onClick: () => setView("bracket") },
                            ]}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="tn-page">
            {index < 0
                ? <Champion t={t} setT={setT} onAgain={newWithSamePlayers} onDone={done} />
                : <Bracket t={t} onPlay={() => { setMatchKey((k) => k + 1); setView("match"); }} onAbandon={abandon} />}
        </div>
    );
}
