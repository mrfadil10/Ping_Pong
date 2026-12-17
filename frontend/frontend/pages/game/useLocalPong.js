// One engine for every match played in this browser: solo (vs bot), local (two players,
// one keyboard) and tournament games. Online matches are simulated on the server.
//
// Physics run at a fixed 50 steps per second (the same speeds the old per-page loops used);
// drawing follows requestAnimationFrame. Countdown, serve delay and pause are part of the
// simulation, so pausing freezes everything and nothing keeps running after unmount.
import { useCallback, useEffect, useRef, useState } from "react";
import { courtTheme, drawBall, drawBanner, drawCourt, drawOverlay, drawPaddle } from "./court";
import { play } from "./sound";

export const COURT_W = 800;
export const COURT_H = 500;

const STEP_MS = 20;
const PADDLE = { w: 10, h: 100, margin: 5, speed: 5 };
const BALL = { r: 10, speed: 5, maxSpeed: 9, speedUp: 1.05 };   // each hit is 5% faster
// Bot levels. speed: pixels per step (a player moves 5); reactsAt: how far across the court
// (0 = your paddle, 1 = its own) the ball must be before it moves; error: how far off it
// aims, as a share of half the paddle; predict: whether it works out where the ball will
// arrive after wall bounces, instead of following the ball's height. An error above 1.2 means
// it sometimes aims past its paddle's edge and misses. Tuned by simulation so that each level
// clearly beats the one below it, and a good player can still beat Hard.
export const BOT_LEVELS = {
    easy: { label: "Easy", speed: 2.5, reactsAt: 0.65, error: 1.2, predict: false },
    normal: { label: "Normal", speed: 4, reactsAt: 0.5, error: 0.9, predict: false },
    hard: { label: "Hard", speed: 4.5, reactsAt: 0.35, error: 1.5, predict: true },
};
export const DEFAULT_BOT = "normal";
const BOT_KEY = "pp_bot_level";

/** The bot level last picked in the game menu (kept in this browser). */
export function savedBotLevel() {
    try {
        const v = localStorage.getItem(BOT_KEY);
        return v in BOT_LEVELS ? v : DEFAULT_BOT;
    } catch { return DEFAULT_BOT; }
}
export function saveBotLevel(level) {
    try { localStorage.setItem(BOT_KEY, level); } catch { /* private mode: not remembered */ }
}
const SERVE_MS = 1000;        // pause after each point
const COUNTDOWN = [3, 2, 1, "GO!"];
const COUNTDOWN_STEP_MS = 1000;

// Keys per player. In solo mode the player may use either set.
const KEYS = {
    local: { p1: { up: ["w"], down: ["s"] }, p2: { up: ["arrowup"], down: ["arrowdown"] } },
    solo: { p1: { up: ["w", "arrowup"], down: ["s", "arrowdown"] }, p2: { up: [], down: [] } },
};
const PAUSE_KEYS = [" ", "p"];
const SCROLL_KEYS = ["arrowup", "arrowdown", " "];

function newMatch() {
    return {
        phase: "countdown",           // countdown | playing | serve | paused | over
        resumeTo: null,               // phase to return to after a pause
        timer: COUNTDOWN.length * COUNTDOWN_STEP_MS,
        score: [0, 0],
        p1: { x: PADDLE.margin, y: (COURT_H - PADDLE.h) / 2 },
        p2: { x: COURT_W - PADDLE.w - PADDLE.margin, y: (COURT_H - PADDLE.h) / 2 },
        ball: { x: COURT_W / 2, y: COURT_H / 2, vx: 0, vy: 0 },
        trail: [],
        botAim: 0,
        bot: null,                    // a BOT_LEVELS entry in solo mode
        sounds: [],                   // effects raised by the last steps, played after them
    };
}

function serve(m, towards) {
    const dir = towards ?? (Math.random() < 0.5 ? -1 : 1);
    m.ball = { x: COURT_W / 2, y: COURT_H / 2, vx: BALL.speed * dir, vy: BALL.speed * (Math.random() < 0.5 ? -1 : 1), speed: BALL.speed };
    m.p1.y = m.p2.y = (COURT_H - PADDLE.h) / 2;
    m.trail = [];
    newBotAim(m);
}

// Where on its paddle the bot tries to meet the ball: off by up to `error` of half the paddle.
function newBotAim(m) {
    m.botAim = (Math.random() * 2 - 1) * (PADDLE.h / 2) * (m.bot?.error ?? 0);
}

// The height at which the ball will reach x, folding its path back at the top and bottom walls.
function arrivalY(ball, x) {
    if (ball.vx <= 0) return ball.y;
    const y = ball.y + ((x - ball.x) / ball.vx) * ball.vy;
    const lo = BALL.r, span = COURT_H - 2 * BALL.r;
    const t = (((y - lo) % (2 * span)) + 2 * span) % (2 * span);
    return lo + (t <= span ? t : 2 * span - t);
}

const clampPaddle = (y) => Math.max(0, Math.min(COURT_H - PADDLE.h, y));

// The further from the paddle centre the ball hits, the steeper it leaves; every hit is a bit faster.
function bounceOff(ball, paddle, dir) {
    const offset = (ball.y - (paddle.y + PADDLE.h / 2)) / (PADDLE.h / 2);   // -1 .. 1
    ball.speed = Math.min(BALL.maxSpeed, ball.speed * BALL.speedUp);
    ball.vx = ball.speed * dir;
    ball.vy = Math.max(-1, Math.min(1, offset)) * ball.speed * 1.2;
    if (Math.abs(ball.vy) < 1.5) ball.vy = ball.vy < 0 ? -1.5 : 1.5;
}

function hits(ball, paddle) {
    return ball.y + BALL.r > paddle.y && ball.y - BALL.r < paddle.y + PADDLE.h;
}

function step(m, held) {
    const bot = m.bot;
    if (m.phase === "countdown" || m.phase === "serve") {
        m.timer -= STEP_MS;
        if (m.timer <= 0) {
            if (m.phase === "countdown") serve(m);
            m.phase = "playing";
        }
        return null;
    }
    if (m.phase !== "playing") return null;

    // Paddles
    const move = (paddle, who) => {
        if (held[who].up) paddle.y -= PADDLE.speed;
        if (held[who].down) paddle.y += PADDLE.speed;
        paddle.y = clampPaddle(paddle.y);
    };
    move(m.p1, "p1");
    if (bot) {
        const coming = m.ball.vx > 0 && m.ball.x > COURT_W * bot.reactsAt;
        const ballY = bot.predict ? arrivalY(m.ball, m.p2.x - BALL.r) : m.ball.y;
        const target = coming ? ballY + m.botAim : COURT_H / 2;
        const centre = m.p2.y + PADDLE.h / 2;
        const delta = target - centre;
        if (Math.abs(delta) > 6) m.p2.y = clampPaddle(m.p2.y + Math.sign(delta) * Math.min(bot.speed, Math.abs(delta)));
    } else {
        move(m.p2, "p2");
    }

    // Ball
    const b = m.ball;
    b.x += b.vx;
    b.y += b.vy;
    if (b.y - BALL.r < 0) { b.y = BALL.r; b.vy = Math.abs(b.vy); m.sounds.push("wall"); }
    if (b.y + BALL.r > COURT_H) { b.y = COURT_H - BALL.r; b.vy = -Math.abs(b.vy); m.sounds.push("wall"); }

    const p1Face = m.p1.x + PADDLE.w;
    const p2Face = m.p2.x;
    if (b.vx < 0 && b.x - BALL.r <= p1Face && b.x > m.p1.x && hits(b, m.p1)) {
        b.x = p1Face + BALL.r;
        bounceOff(b, m.p1, 1);
        newBotAim(m);
        m.sounds.push("paddle");
    } else if (b.vx > 0 && b.x + BALL.r >= p2Face && b.x < p2Face + PADDLE.w && hits(b, m.p2)) {
        b.x = p2Face - BALL.r;
        bounceOff(b, m.p2, -1);
        m.sounds.push("paddle");
    }

    m.trail.push({ x: b.x, y: b.y });
    if (m.trail.length > 7) m.trail.shift();

    // Points
    const scorer = b.x + BALL.r < 0 ? 1 : b.x - BALL.r > COURT_W ? 0 : null;
    if (scorer === null) return null;
    m.score[scorer] += 1;
    return scorer;
}

function countdownLabel(m) {
    const left = Math.max(0, m.timer - 1);
    return COUNTDOWN[COUNTDOWN.length - 1 - Math.floor(left / COUNTDOWN_STEP_MS)];
}

function draw(ctx, m, theme) {
    if (m.phase === "countdown") {
        const shown = countdownLabel(m);
        drawBanner(ctx, COURT_W, COURT_H, theme, shown, shown === "GO!" ? null : "Get ready");
        return;
    }
    drawCourt(ctx, COURT_W, COURT_H, theme, m.score[0], m.score[1]);
    if (m.phase !== "over") drawBall(ctx, m.ball.x, m.ball.y, BALL.r, theme, m.trail);
    drawPaddle(ctx, m.p1.x, m.p1.y, PADDLE.w, PADDLE.h, theme.p1, theme);
    drawPaddle(ctx, m.p2.x, m.p2.y, PADDLE.w, PADDLE.h, theme.p2, theme);
    if (m.phase === "paused") drawOverlay(ctx, COURT_W, COURT_H, theme, "PAUSED", "Click, Space or P to resume");
}

/**
 * canvasRef: the <canvas> to draw on (800x500).
 * mode: "solo" (right paddle is the bot) or "local"; level: a BOT_LEVELS key for solo.
 * onEnd({ winner: 1 | 2, score: [p1, p2] }) is called once when someone reaches `goal`.
 * Returns { score, phase, togglePause, hold(player, direction, isDown) }.
 */
export default function useLocalPong({ canvasRef, mode = "local", goal = 5, table = "black", level = DEFAULT_BOT, onEnd }) {
    const [score, setScore] = useState([0, 0]);
    const [phase, setPhase] = useState("countdown");
    const matchRef = useRef(null);
    const heldRef = useRef({ p1: { up: false, down: false }, p2: { up: false, down: false } });
    const touchRef = useRef({ p1: { up: false, down: false }, p2: { up: false, down: false } });
    const onEndRef = useRef(onEnd);
    onEndRef.current = onEnd;

    const togglePause = useCallback(() => {
        const m = matchRef.current;
        if (!m) return;
        if (m.phase === "paused") {
            m.phase = m.resumeTo;
            m.resumeTo = null;
        } else if (m.phase === "playing" || m.phase === "serve") {
            m.resumeTo = m.phase;
            m.phase = "paused";
        }
        setPhase(m.phase);
    }, []);

    const hold = useCallback((player, direction, isDown) => {
        touchRef.current[player][direction] = isDown;
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext("2d");
        const theme = courtTheme(table);
        const keymap = KEYS[mode] || KEYS.local;
        const bot = mode === "solo";
        const pressed = new Set();
        const m = newMatch();
        if (bot) m.bot = BOT_LEVELS[level] || BOT_LEVELS[DEFAULT_BOT];
        matchRef.current = m;
        let frame = 0;
        let last = performance.now();
        let acc = 0;
        let shownPhase = m.phase;
        let shownCount = null;

        const readHeld = () => {
            for (const who of ["p1", "p2"]) {
                for (const dir of ["up", "down"]) {
                    heldRef.current[who][dir] = touchRef.current[who][dir] || keymap[who][dir].some((k) => pressed.has(k));
                }
            }
        };

        const tick = (now) => {
            acc += Math.min(now - last, 250);   // after a hidden tab, don't fast-forward
            last = now;
            while (acc >= STEP_MS) {
                acc -= STEP_MS;
                readHeld();
                const scorer = step(m, heldRef.current);
                if (scorer !== null) {
                    setScore([...m.score]);
                    if (m.score[scorer] >= goal) {
                        m.phase = "over";
                        m.sounds.push(bot && scorer === 1 ? "lose" : "win");
                        onEndRef.current?.({ winner: scorer + 1, score: [...m.score] });
                    } else {
                        m.phase = "serve";
                        m.sounds.push("point");
                        m.timer = SERVE_MS;
                        serve(m, scorer === 0 ? 1 : -1);   // towards the player who conceded
                    }
                }
            }
            if (m.phase === "countdown" && countdownLabel(m) !== shownCount) {
                shownCount = countdownLabel(m);
                m.sounds.push(shownCount === "GO!" ? "go" : "count");
            }
            // One of each kind per frame is enough.
            new Set(m.sounds.splice(0)).forEach(play);
            if (m.phase !== shownPhase) {
                shownPhase = m.phase;
                setPhase(m.phase);
            }
            draw(ctx, m, theme);
            if (m.phase !== "over") frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);

        const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "");
        const onKeyDown = (e) => {
            if (typing(e)) return;
            const key = e.key.toLowerCase();
            if (SCROLL_KEYS.includes(key)) e.preventDefault();
            if (PAUSE_KEYS.includes(key) && !e.repeat) togglePause();
            pressed.add(key);
        };
        const onKeyUp = (e) => pressed.delete(e.key.toLowerCase());
        // Leaving the tab or window pauses the match instead of letting it play on.
        const onAway = () => {
            pressed.clear();
            if (m.phase === "playing" || m.phase === "serve") togglePause();
        };
        const onVisibility = () => { if (document.hidden) onAway(); };
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", onAway);
        document.addEventListener("visibilitychange", onVisibility);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", onAway);
            document.removeEventListener("visibilitychange", onVisibility);
            if (matchRef.current === m) matchRef.current = null;
        };
    }, [canvasRef, mode, goal, table, level, togglePause]);

    return { score, phase, togglePause, hold };
}
