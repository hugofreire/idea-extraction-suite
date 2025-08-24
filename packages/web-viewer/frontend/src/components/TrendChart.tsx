import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface SearchDataPoint {
  month: string;
  searches: number;
}

interface TrendChartProps {
  searchData: SearchDataPoint[];
  title: string;
  className?: string;
}

export default function TrendChart({ searchData, title, className = '' }: TrendChartProps) {
  if (!searchData || searchData.length === 0) {
    return (
      <div className={`card ${className}`} style={{ padding: '16px' }}>
        <h3 style={{ 
          color: '#202124', 
          fontSize: '16px', 
          fontWeight: 'bold',
          marginBottom: '16px'
        }}>
          {title}
        </h3>
        <div style={{
          textAlign: 'center',
          padding: '48px 24px',
          color: '#5f6368',
          fontStyle: 'italic'
        }}>
          📊 No search trend data available
        </div>
      </div>
    );
  }

  // Sort data by month to ensure proper chronological order
  const sortedData = [...searchData].sort((a, b) => {
    return new Date(a.month + '-01').getTime() - new Date(b.month + '-01').getTime();
  });

  // Format months for display
  const formatMonth = (monthStr: string) => {
    try {
      const [year, month] = monthStr.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1);
      return date.toLocaleDateString('en-US', { 
        year: '2-digit', 
        month: 'short' 
      });
    } catch {
      return monthStr;
    }
  };

  // Calculate trend direction
  const firstValue = sortedData[0]?.searches || 0;
  const lastValue = sortedData[sortedData.length - 1]?.searches || 0;
  const trendChange = firstValue > 0 ? ((lastValue - firstValue) / firstValue) * 100 : 0;
  const trendDirection = trendChange > 5 ? 'up' : trendChange < -5 ? 'down' : 'stable';
  
  const getTrendColor = () => {
    switch (trendDirection) {
      case 'up': return '#34a853';
      case 'down': return '#ea4335';
      default: return '#fbbc04';
    }
  };

  const getTrendIcon = () => {
    switch (trendDirection) {
      case 'up': return '📈';
      case 'down': return '📉';
      default: return '➡️';
    }
  };

  const chartData = {
    labels: sortedData.map(point => formatMonth(point.month)),
    datasets: [
      {
        label: 'Search Volume',
        data: sortedData.map(point => point.searches),
        borderColor: '#1a73e8',
        backgroundColor: 'rgba(26, 115, 232, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#1a73e8',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#fff',
        bodyColor: '#fff',
        borderColor: '#1a73e8',
        borderWidth: 1,
        displayColors: false,
        callbacks: {
          label: function(context: any) {
            return `Search Volume: ${context.parsed.y.toLocaleString()}`;
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
        ticks: {
          color: '#5f6368',
          font: {
            size: 12
          }
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
        ticks: {
          color: '#5f6368',
          font: {
            size: 12
          },
          callback: function(value: any) {
            if (value >= 1000000) {
              return (value / 1000000).toFixed(1) + 'M';
            }
            if (value >= 1000) {
              return (value / 1000).toFixed(0) + 'K';
            }
            return value;
          }
        }
      }
    },
    elements: {
      point: {
        hoverBackgroundColor: '#1a73e8',
      }
    }
  };

  // Calculate basic statistics
  const maxValue = Math.max(...sortedData.map(point => point.searches));
  const minValue = Math.min(...sortedData.map(point => point.searches));
  const avgValue = sortedData.reduce((sum, point) => sum + point.searches, 0) / sortedData.length;

  return (
    <div className={`card ${className}`} style={{ padding: '20px' }}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 style={{ 
            color: '#202124', 
            fontSize: '16px', 
            fontWeight: 'bold',
            marginBottom: '8px'
          }}>
            {title}
          </h3>
          <div className="flex items-center space-x-4" style={{ fontSize: '14px', color: '#5f6368' }}>
            <div className="flex items-center">
              <span style={{ marginRight: '4px' }}>{getTrendIcon()}</span>
              <span style={{ color: getTrendColor(), fontWeight: 'bold' }}>
                {Math.abs(trendChange).toFixed(1)}% 
              </span>
              <span style={{ marginLeft: '4px' }}>
                {trendDirection === 'up' ? 'increase' : trendDirection === 'down' ? 'decrease' : 'stable'}
              </span>
            </div>
            <div>
              <span style={{ fontWeight: 'bold' }}>{sortedData.length}</span> data points
            </div>
          </div>
        </div>
        
        <div style={{ textAlign: 'right', fontSize: '12px', color: '#5f6368' }}>
          <div>Max: {maxValue.toLocaleString()}</div>
          <div>Avg: {Math.round(avgValue).toLocaleString()}</div>
          <div>Min: {minValue.toLocaleString()}</div>
        </div>
      </div>
      
      <div style={{ height: '300px', position: 'relative' }}>
        <Line data={chartData} options={chartOptions} />
      </div>
      
      {sortedData.length > 0 && (
        <div style={{ 
          marginTop: '16px', 
          fontSize: '12px', 
          color: '#5f6368',
          textAlign: 'center'
        }}>
          Data from {formatMonth(sortedData[0].month)} to {formatMonth(sortedData[sortedData.length - 1].month)}
        </div>
      )}
    </div>
  );
}