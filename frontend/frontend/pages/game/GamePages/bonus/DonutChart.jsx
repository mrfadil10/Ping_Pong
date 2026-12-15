import React from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import './style/DonutChart.css'; // Import the external CSS file

ChartJS.register(ArcElement, Tooltip, Legend);

const DonutChart = ({profile}) => {
  const wins = Number(profile.wins) || 0;
  const loss = Number(profile.loss) || 0;
  const total = wins + loss;
  const hasGames = total > 0;
  // Rounded to one decimal; with no games there is no rate to show.
  const winRate = hasGames ? Math.round((wins / total) * 1000) / 10 : null;
  const lossRate = hasGames ? Math.round((loss / total) * 1000) / 10 : null;
  const data = {
    labels: hasGames ? ['Win Rate', 'Loss Rate'] : ['No games yet'],
    datasets: [
      {
        label: 'Win/Loss Ratio',
        data: hasGames ? [wins, loss] : [1],
        backgroundColor: hasGames ? ['#00f0ff', '#ff0055'] : ['rgba(142, 164, 200, 0.18)'],
        hoverBackgroundColor: hasGames ? ['#67e8f9', '#ff4d88'] : ['rgba(142, 164, 200, 0.18)'],
        borderWidth: 0, // No border
      },
    ],
  };

  const options = {
    cutout: '50%', // Cutout for the donut shape
    responsive: true,
    plugins: {
      legend: {
        display: false, // Disable default legend
      },
      tooltip: {
        enabled: false, // Disable tooltips for better control
      },
      // The bar chart registers the datalabels plugin globally; keep it off the donut.
      datalabels: {
        display: false,
      },
    },
    layout: {
      padding: {
        top: 0,
        bottom: 0,
      },
    },
  };

  // Custom HTML for displaying text inside the chart
  const renderCenterText = () => (
    <div className="center-text">
      <p className="percentage-text">{hasGames ? `${Math.round(winRate)}%` : '—'}</p>
    </div>
  );

  return (
    <div className="donut-chart-container">

      <div className="chart-container">
        {renderCenterText()}
        <div className="cercle"><Doughnut data={data} options={options} /></div>
      </div>

      <div className="legend-container">

        <div className="legend-item">
          <div className="color-box" style={{ backgroundColor: '#00f0ff' }} />
          <span className="legend-text">Win Rate</span>
          <span className="legend-value">{hasGames ? `${winRate}%` : '—'}</span>
        </div>

        <div className="legend-item ">
          <div className="color-box" style={{ backgroundColor: '#ff0055' }} />
          <span className="legend-text">Loss Rate</span>
          <span className="legend-value">{hasGames ? `${lossRate}%` : '—'}</span>
        </div>

      </div>
    </div>
  );
};

export default DonutChart;
