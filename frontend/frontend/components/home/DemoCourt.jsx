import { useEffect, useRef, useState } from "react";
import { courtTheme, drawBall, drawCourt, drawPaddle } from "../../pages/game/court";

// A small rally on the home page: two bots play each other, and a visitor can take the
// pink paddle by moving a pointer (or a finger) over the table. It draws with the same
// court as real matches, so what you see is what you get after signing in.

const W = 800;
const H = 500;
const PADDLE = { w: 10, h: 100, margin: 5 };
const BALL_R = 10;
const START_SPEED = 5.5;
const MAX_SPEED = 10;
const BOT_SPEED = 5.2;
const STEP_MS = 1000 / 60;
const GAME_TO = 5;
const HUMAN_TIMEOUT_MS = 2500;   // after this long without input the bot takes the paddle back

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function newState() {
    return {
        score: [0, 0],
        p1: (H - PADDLE.h) / 2,
        p2: (H - PADDLE.h) / 2,
        aim: [0, 0],
        ball: { x: W / 2, y: H / 2, vx: START_SPEED, vy: 2.4, speed: START_SPEED },
        trail: [],
        serveIn: 40,
        human: null,         // pointer y while a visitor is playing
        humanAt: 0,
    };
}

function serve(s, towards) {
    const angle = (Math.random() * 0.8 - 0.4);
    s.ball = {
        x: W / 2, y: H / 2,
        vx: Math.cos(angle) * START_SPEED * towards,
        vy: Math.sin(angle) * START_SPEED,
        speed: START_SPEED,
    };
    s.trail = [];
    s.serveIn = 45;
    s.aim = [newAim(), newAim()];
}

// Bots aim off-centre so rallies end now and then.
const newAim = () => (Math.random() * 2 - 1) * PADDLE.h * 0.55;

function moveBot(y, target, speed) {
    const centre = y + PADDLE.h / 2;
    const d = target - centre;
    return clamp(y + Math.max(-speed, Math.min(speed, d)));
}

const clamp = (y) => Math.max(0, Math.min(H - PADDLE.h, y));

function bounce(s, paddleY, dir) {
    const rel = (s.ball.y - (paddleY + PADDLE.h / 2)) / (PADDLE.h / 2);
    const angle = rel * (Math.PI / 4);
    s.ball.speed = Math.min(MAX_SPEED, s.ball.speed * 1.06);
    s.ball.vx = Math.cos(angle) * s.ball.speed * dir;
    s.ball.vy = Math.sin(angle) * s.ball.speed;
    s.aim = [newAim(), newAim()];
}

function step(s, now) {
    if (s.human !== null && now - s.humanAt > HUMAN_TIMEOUT_MS) s.human = null;

    // Paddles: the right bot always plays; the left one unless a visitor has it.
    const b = s.ball;
    const comingLeft = b.vx < 0;
    if (s.human !== null) {
        s.p1 = clamp(s.human - PADDLE.h / 2);
    } else {
        s.p1 = moveBot(s.p1, comingLeft ? b.y + s.aim[0] : H / 2, comingLeft ? BOT_SPEED : BOT_SPEED / 2);
    }
    s.p2 = moveBot(s.p2, !comingLeft ? b.y + s.aim[1] : H / 2, !comingLeft ? BOT_SPEED : BOT_SPEED / 2);

    if (s.serveIn > 0) {
        s.serveIn -= 1;
        return;
    }

    b.x += b.vx;
    b.y += b.vy;
    if (b.y < BALL_R) { b.y = BALL_R; b.vy = Math.abs(b.vy); }
    if (b.y > H - BALL_R) { b.y = H - BALL_R; b.vy = -Math.abs(b.vy); }

    const leftFace = PADDLE.margin + PADDLE.w;
    const rightFace = W - PADDLE.margin - PADDLE.w;
    if (b.vx < 0 && b.x - BALL_R <= leftFace && b.x > PADDLE.margin && b.y > s.p1 - BALL_R && b.y < s.p1 + PADDLE.h + BALL_R) {
        b.x = leftFace + BALL_R;
        bounce(s, s.p1, 1);
    } else if (b.vx > 0 && b.x + BALL_R >= rightFace && b.x < W - PADDLE.margin && b.y > s.p2 - BALL_R && b.y < s.p2 + PADDLE.h + BALL_R) {
        b.x = rightFace - BALL_R;
        bounce(s, s.p2, -1);
    }

    s.trail.push({ x: b.x, y: b.y });
    if (s.trail.length > 8) s.trail.shift();

    if (b.x < -BALL_R || b.x > W + BALL_R) {
        const winner = b.x < 0 ? 1 : 0;
        s.score[winner] += 1;
        if (s.score[winner] > GAME_TO) s.score = [0, 0];
        serve(s, winner === 0 ? 1 : -1);
    }
}

function draw(ctx, s, theme) {
    drawCourt(ctx, W, H, theme, s.score[0], s.score[1]);
    drawPaddle(ctx, PADDLE.margin, s.p1, PADDLE.w, PADDLE.h, theme.p1, theme);
    drawPaddle(ctx, W - PADDLE.margin - PADDLE.w, s.p2, PADDLE.w, PADDLE.h, theme.p2, theme);
    drawBall(ctx, s.ball.x, s.ball.y, BALL_R, theme, s.trail);
}

export default function DemoCourt() {
    const canvasRef = useRef(null);
    const stateRef = useRef(newState());
    const [running, setRunning] = useState(() => !reducedMotion());
    const [playing, setPlaying] = useState(false);   // a visitor has the pink paddle

    // Size the backing store to the device so the court stays sharp.
    useEffect(() => {
        const canvas = canvasRef.current;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * ratio;
        canvas.height = H * ratio;
        const ctx = canvas.getContext("2d");
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        draw(ctx, stateRef.current, courtTheme("black"));
    }, []);

    // Run only while on screen, the tab is visible and motion is welcome.
    useEffect(() => {
        if (!running) return undefined;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        const theme = courtTheme("black");
        let visible = true;
        let frame = 0;
        let last = performance.now();
        let acc = 0;
        let wasPlaying = false;

        const tick = (now) => {
            frame = requestAnimationFrame(tick);
            if (!visible || document.hidden) { last = now; return; }
            acc += Math.min(now - last, 100);
            last = now;
            while (acc >= STEP_MS) {
                step(stateRef.current, now);
                acc -= STEP_MS;
            }
            draw(ctx, stateRef.current, theme);
            const isPlaying = stateRef.current.human !== null;
            if (isPlaying !== wasPlaying) {
                wasPlaying = isPlaying;
                setPlaying(isPlaying);
            }
        };

        const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
        io.observe(canvas);
        frame = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(frame);
            io.disconnect();
        };
    }, [running]);

    const follow = (e) => {
        if (!running) return;
        const rect = canvasRef.current.getBoundingClientRect();
        stateRef.current.human = ((e.clientY - rect.top) / rect.height) * H;
        stateRef.current.humanAt = performance.now();
    };

    return (
        <figure className="hm-demo">
            <div className="hm-demo-frame">
                <canvas
                    ref={canvasRef}
                    className="hm-demo-canvas"
                    onPointerMove={follow}
                    onPointerDown={follow}
                    role="img"
                    aria-label="Live demo: two paddles rallying a ball across a ping pong table"
                />
                {!running && (
                    <button type="button" className="hm-demo-start" onClick={() => setRunning(true)}>
                        Start demo
                    </button>
                )}
                <span className={`hm-demo-tag${playing ? " is-you" : ""}`} aria-live="polite">
                    {playing ? "You have the pink paddle" : "Live demo"}
                </span>
            </div>
            <figcaption>
                Move your pointer over the table, or tap it, to take the pink paddle.
            </figcaption>
        </figure>
    );
}
