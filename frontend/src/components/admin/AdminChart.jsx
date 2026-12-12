import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const CHART_COLORS = ["#E84D68", "#2C314A", "#159447", "#F59E0B", "#6366F1"];

function AdminChart({
  title,
  subtitle,
  type = "bar",
  data = [],
  xKey = "name",
  dataKey = "value",
  seriesLabel = "Value",
  height = 280,
  emptyLabel = "No analytics data available yet."
}) {
  return (
    <div className="rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-5 shadow-xs">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-[#333333]">{title}</h3>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-[#666666]">{subtitle}</p>
        ) : null}
      </div>

      {!Array.isArray(data) || data.length === 0 ? (
        <div
          style={{ height }}
          className="flex items-center justify-center rounded-lg border border-dashed border-[#DDDDDD] bg-[#F0F3F9]/60 text-xs text-[#666666]"
        >
          {emptyLabel}
        </div>
      ) : (
        <div style={{ width: "100%", height }}>
          <ResponsiveContainer width="100%" height="100%">
            {type === "area" ? (
              <AreaChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#666666" }} />
                <YAxis tick={{ fontSize: 11, fill: "#666666" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey={dataKey}
                  name={seriesLabel}
                  stroke="#E84D68"
                  fill="#E84D68"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            ) : type === "pie" ? (
              <PieChart>
                <Pie
                  data={data}
                  dataKey={dataKey}
                  nameKey={xKey}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {data.map((entry, idx) => (
                    <Cell
                      key={entry[xKey] || idx}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            ) : (
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#666666" }} />
                <YAxis tick={{ fontSize: 11, fill: "#666666" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey={dataKey}
                  name={seriesLabel}
                  fill="#2C314A"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default AdminChart;
