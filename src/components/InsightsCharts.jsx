import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

// Sleek flat color palette for the charts
const COLORS = ['#38bdf8', '#10b981', '#fbbf24', '#f43f5e', '#6366f1', '#a855f7'];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        <p className="font-medium text-sm m-0">{`${payload[0].name}: ${payload[0].value.toFixed(1)}`}</p>
      </div>
    );
  }
  return null;
};

export default function InsightsCharts({ components, pointsEarned, pointsLost, pointsRemaining }) {
  // Filter out components with 0 weight for the pie chart
  const pieData = components.filter(c => c.weight > 0).map(c => ({
    name: c.name || 'Unnamed Component',
    value: c.weight,
  }));

  // Bar chart data scaling to 10.0
  const barData = [
    {
      name: 'Points Out Of 10',
      Earned: pointsEarned,
      Lost: pointsLost,
      Remaining: pointsRemaining,
    }
  ];

  return (
    <div className="flex-col gap-6 w-full">
      
      {/* Points Tracker Bar Chart */}
      <div className="card w-full">
        <h3 className="mb-4">Points Tracker (Out of 10.0)</h3>
        <div style={{ width: '100%', height: 120 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={barData}
              margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" horizontal={false} />
              <XAxis type="number" domain={[0, 10]} stroke="#94a3b8" />
              <YAxis type="category" dataKey="name" hide />
              <Tooltip 
                cursor={{fill: 'rgba(255,255,255,0.05)'}}
                contentStyle={{ backgroundColor: '#1e293b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}
              />
              <Legend verticalAlign="top" height={36}/>
              <Bar dataKey="Earned" stackId="a" fill="#10b981" radius={[4, 0, 0, 4]} />
              <Bar dataKey="Remaining" stackId="a" fill="#38bdf8" />
              <Bar dataKey="Lost" stackId="a" fill="#f43f5e" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weight Distribution Donut Chart */}
      <div className="card w-full">
        <h3 className="mb-4">Weight Distribution</h3>
        {pieData.length > 0 ? (
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={0}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center text-muted" style={{ height: 300 }}>
            No weights added yet.
          </div>
        )}
      </div>

    </div>
  );
}
