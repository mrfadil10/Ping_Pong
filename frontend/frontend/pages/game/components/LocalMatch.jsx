import { useRef } from "react";
import useLocalPong, { COURT_H, COURT_W } from "../useLocalPong";
import MatchHud from "./MatchHud";
import { PlayersBar, TouchPad } from "./MatchParts";
import "../GameCss/App.css";

/**
 * A match played in this browser (solo, local or tournament).
 * left / right: { name, avatar }; mode: "solo" | "local"; level: the bot level (solo);
 * onEnd({ winner: 1 | 2, score }).
 */
export default function LocalMatch({ left, right, mode = "local", goal, table, level, onEnd, leave = true }) {
    const canvasRef = useRef(null);
    const { phase, togglePause, hold } = useLocalPong({ canvasRef, mode, goal, table, level, onEnd });
    const solo = mode === "solo";

    const controls = solo
        ? [{ who: "You", keys: ["↑", "↓"] }]
        : [{ who: left.name, keys: ["W", "S"] }, { who: right.name, keys: ["↑", "↓"] }];
    controls.push({ who: "Pause", keys: ["P"] });

    const pads = solo
        ? [{ label: null, name: "Move paddle", onHold: (dir, down) => hold("p1", dir, down) }]
        : [
            { label: "P1", name: left.name, onHold: (dir, down) => hold("p1", dir, down) },
            { label: "P2", name: right.name, onHold: (dir, down) => hold("p2", dir, down) },
        ];

    const canPause = phase === "playing" || phase === "serve" || phase === "paused";

    return (
        <>
            <PlayersBar left={left} right={right} />
            <MatchHud goal={goal} controls={controls} leave={leave} />
            <div className={`game-container${phase === "paused" ? " is-paused" : ""}`}>
                <canvas
                    ref={canvasRef}
                    width={COURT_W}
                    height={COURT_H}
                    id="pong"
                    onClick={togglePause}
                    aria-label={phase === "paused" ? "Match paused. Click to resume." : "Pong table. Click to pause."}
                />
                <button
                    type="button"
                    className="pause-btn"
                    onClick={togglePause}
                    disabled={!canPause}
                    aria-pressed={phase === "paused"}
                >
                    {phase === "paused" ? "▶ Resume" : "❚❚ Pause"}
                </button>
                <TouchPad groups={pads} />
            </div>
        </>
    );
}
