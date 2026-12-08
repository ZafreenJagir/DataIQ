
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

export default function QualityChart({ data = [] }) {
  return (
    <div className="chart-card">
      <div className="section-heading">
        <div>
          <h3>Data Quality Trend</h3>
          <p>Quality score changes over time</p>
        </div>
        <span className="chart-period">Last 7 analyses</span>
      </div>

      {data.length === 0 ? (
        <div className="chart-empty">
          <div className="empty-chart-icon">⌁</div>
          <p>No analysis history available</p>
          <span>Upload and analyse a dataset to see your quality trend.</span>
        </div>
      ) : (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="qualityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8069e9" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#8069e9" stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eceef4" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#8069e9"
                strokeWidth={2.5}
                fill="url(#qualityGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
