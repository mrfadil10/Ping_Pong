import React from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
} from 'chart.js';

// Enregistrer les composants nécessaires de Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler
);

const ScoreGraph = ({ gameData, labels }) => {
  const data = {
    labels: labels,
    datasets: [
      {
        fill: true,
        label: 'Score-XP',
        data: gameData, // Vos données de score ici
        borderColor: '#00f0ff',
        backgroundColor: 'rgba(0, 240, 255, 0.14)',
        tension: 0.35,
        pointRadius: 5,
        pointBackgroundColor: '#fcee0a',
        pointBorderColor: '#05060b',
        pointHoverRadius: 9,
      },
    ],
  };

  const options = {
    responsive: true,
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(148, 163, 184, 0.16)',
        },
        ticks: {
          color: '#cbd5e1',
          font: {
            size: 12,
          },
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#cbd5e1',
          font: {
            size: 12,
          },
        },
      },
    },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          color: '#f8fafc',
          font: {
            size: 15,
          },
        },
      },
    },
  };

  return (
    <div style={{ 
      backgroundColor: 'rgba(11, 14, 28, 0.90)', 
      padding: '20px',
      width: '100%',
      maxWidth: '800px',
      boxSizing: 'border-box',
      margin: '0 auto',
      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.65), 0 0 20px rgba(0, 240, 255, 0.14)',
      border: '1px solid rgba(0, 240, 255, 0.35)',
      borderTop: '2px solid #fcee0a',
      clipPath: 'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))',
    }}>
      <Line data={data} options={options} />
    </div>
  );
};

// Exemple d'utilisation:
const App = ({profile}) => {
  const sampleData = Array.isArray(profile.score_table) ? profile.score_table : [profile.score_table];
  const labels = sampleData.map((_, index) => `${index + 1}`);

  // const sampleData = [0, '90', 70, 130, 100, 150];
  // const labels = ['Jan', 'Fev', 'Mar', 'Avr', 'Mai', 'Jun'];

  return (
    <div>
      <ScoreGraph gameData={sampleData} labels={labels} />
    </div>
  );
};

export default App;