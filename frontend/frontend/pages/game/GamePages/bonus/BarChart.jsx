import React from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import './style/BarChart.css'; // Add CSS file for custom styles

// Register necessary chart components and plugins
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ChartDataLabels);

const BarChart = ({profile}) => {
  let win = profile.wins;
  let los = profile.loss;
  const data = {
    labels: ['Win', 'Loss'], // Categories for each bar
    datasets: [
      {
        label: 'Win/Loss Streak',
        data: [win, los], // Win and Loss values
        backgroundColor: ['#00f0ff', '#ff0055'],
        borderRadius: 3,
        barThickness: 44,
        
      },
    ],
  };

  const options = {
    indexAxis: 'y', // Horizontal bars
    responsive: true,
    scales: {
      x: {
        grid: {
          color: 'rgba(148, 163, 184, 0.14)',
        },
        ticks: {
          color: '#cbd5e1',
        },
      },
      y: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#f8fafc',
          padding: 10,
        },
      },
    },
    plugins: {
      legend: {
        display: false, // Hide the legend (since it's custom in this design)
      },
      tooltip: {
        enabled: true, // Enable tooltips for interactivity
      },
      datalabels: {
        anchor: 'center',
        align: 'center',
        color: 'white', // Color of the labels
        font: {
          size: 14, // Font size for labels
          weight: 'bold',
        },
        formatter: (value) => value, // Display the value inside the bar
      },
    },
  };

  return (
    <div className="bar-chart-container">
      <h2 className="chart-title">Win/Loss Streak</h2>
      <Bar data={data} options={options} />
    </div>
  );
};

export default BarChart;
