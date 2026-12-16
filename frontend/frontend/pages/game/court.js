// Shared look for every match canvas (solo, local, online, tournament).
// Player 1 is pink on the left, player 2 is cyan on the right, the ball is yellow,
// matching the player cards above the table.

const DISPLAY_FONT = "Orbitron, Rajdhani, system-ui, sans-serif";
// Orbitron draws 0 as a slashed box, which reads oddly at this size, so scores use Rajdhani.
const SCORE_FONT = "Rajdhani, system-ui, sans-serif";

export function courtTheme(table) {
    if (table === "white") {
        return {
            bg: "#eef2f8",
            line: "rgba(15, 20, 40, 0.22)",
            score: "rgba(15, 20, 40, 0.16)",
            text: "#0b0e1c",
            veil: "rgba(238, 242, 248, 0.75)",
            p1: "#e6004c",
            p2: "#00a3b8",
            ball: "#ff7a00",
            glow: 0.35,
        };
    }
    return {
        bg: table && table !== "black" ? table : "#05070e",
        line: "rgba(142, 164, 200, 0.35)",
        score: "rgba(241, 245, 249, 0.14)",
        text: "#f1f5f9",
        veil: "rgba(5, 7, 14, 0.55)",
        p1: "#ff0055",
        p2: "#00f0ff",
        ball: "#fcee0a",
        glow: 1,
    };
}

// Table, dashed centre net and the two scores (large and faint, behind play).
export function drawCourt(ctx, w, h, theme, score1, score2) {
    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 12);
    ctx.lineTo(w / 2, h - 12);
    ctx.stroke();
    ctx.setLineDash([]);

    if (score1 !== undefined && score2 !== undefined) {
        ctx.fillStyle = theme.score;
        ctx.font = `700 ${Math.round(h * 0.34)}px ${SCORE_FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(score1), w / 4, h / 2);
        ctx.fillText(String(score2), (w * 3) / 4, h / 2);
    }
    ctx.restore();
}

export function drawPaddle(ctx, x, y, width, height, color, theme) {
    const r = Math.min(width / 2, 5);
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 18 * theme.glow;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

export function drawBall(ctx, x, y, radius, theme, trail = []) {
    ctx.save();
    ctx.fillStyle = theme.ball;
    trail.forEach((pt, idx) => {
        const ratio = (idx + 1) / (trail.length + 1);
        ctx.globalAlpha = ratio * 0.35;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius * (0.45 + ratio * 0.45), 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.shadowColor = theme.ball;
    ctx.shadowBlur = 16 * theme.glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// Big centred text over whatever is already drawn (pause screen, serve countdown).
export function drawOverlay(ctx, w, h, theme, text, sub) {
    ctx.save();
    ctx.fillStyle = theme.veil;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = theme.text;
    ctx.shadowColor = theme.p2;
    ctx.shadowBlur = 24 * theme.glow;
    const size = String(text).length > 3 ? 0.14 : 0.24;
    ctx.font = `900 ${Math.round(h * size)}px ${DISPLAY_FONT}`;
    ctx.fillText(String(text), w / 2, h / 2 - (sub ? 16 : 0));
    if (sub) {
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.7;
        ctx.font = `600 ${Math.round(h * 0.045)}px ${DISPLAY_FONT}`;
        ctx.fillText(sub, w / 2, h / 2 + h * 0.14);
    }
    ctx.restore();
}

// Countdown / "GO" card drawn over an empty court.
export function drawBanner(ctx, w, h, theme, text, sub) {
    drawCourt(ctx, w, h, theme);
    drawOverlay(ctx, w, h, theme, text, sub);
}
