import { Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler } from "chart.js";
import { shortDate, signed } from "./usePlayerStats";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

const WIN = "#00f0ff";
const LOSS = "#ff4d88";
const INK = "#8ea4c8";
const GRID = "rgba(142, 164, 200, 0.12)";

/** Score after each match, oldest to newest. One series: no legend; the tooltip tells the match. */
export default function RatingChart({ timeline }) {
    // Dates on the axis; when every match is within about a day, times say more.
    const span = timeline.length ? new Date(timeline.at(-1).date) - new Date(timeline[0].date) : 0;
    const sameDay = span < 36 * 3600 * 1000;
    const labels = timeline.map((m) => (sameDay
        ? new Date(m.date).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
        : shortDate(m.date)));
    const data = {
        labels,
        datasets: [{
            data: timeline.map((m) => m.rating),
            borderColor: WIN,
            borderWidth: 2,
            backgroundColor: "rgba(0, 240, 255, 0.10)",
            fill: true,
            tension: 0.25,
            pointRadius: timeline.length > 30 ? 0 : 4,
            pointHoverRadius: 6,
            pointHitRadius: 12,
            pointBackgroundColor: timeline.map((m) => (m.won ? WIN : LOSS)),
            pointBorderColor: "#0b0e1c",
            pointBorderWidth: 2,
        }],
    };
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        animation: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? false : { duration: 400 },
        plugins: {
            legend: { display: false },
            datalabels: { display: false },
            tooltip: {
                backgroundColor: "#11162c",
                borderColor: "rgba(0, 240, 255, 0.4)",
                borderWidth: 1,
                titleColor: "#f1f5f9",
                bodyColor: "#f1f5f9",
                padding: 10,
                displayColors: false,
                titleFont: { family: "Rajdhani", size: 14, weight: "700" },
                bodyFont: { family: "Rajdhani", size: 14 },
                callbacks: {
                    title: (items) => new Date(timeline[items[0].dataIndex].date)
                        .toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }),
                    label: (item) => {
                        const m = timeline[item.dataIndex];
                        return [`Rating ${m.rating}${m.delta != null ? ` (${signed(m.delta)})` : ""}`, `${m.won ? "Won" : "Lost"} ${m.score}–${m.opponent_score} vs ${m.opponent}`];
                    },
                },
            },
        },
        scales: {
            x: {
                grid: { display: false },
                border: { color: GRID },
                ticks: { color: INK, font: { family: "Rajdhani", size: 13 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 7 },
            },
            y: {
                beginAtZero: false,
                grace: "10%",
                grid: { color: GRID },
                border: { display: false },
                ticks: { color: INK, font: { family: "Rajdhani", size: 13 }, maxTicksLimit: 5, precision: 0 },
            },
        },
    };
    return (
        <div className="rating-chart">
            <Line data={data} options={options} aria-hidden="true" />
        </div>
    );
}
