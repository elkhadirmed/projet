import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  PieChart,
  Pie,
} from 'recharts';

const CATEGORY_COLORS = {
  officier:     { bar: '#4f86c6', light: '#c7ddf5' },
  officier_rang:{ bar: '#3aafa9', light: '#b2e5e3' },
  eodr:         { bar: '#9b6dde', light: '#ddd0f7' },
};

const CATEGORY_LABELS = {
  officier:      'Officier',
  officier_rang: 'Officier du Rang',
  eodr:          'EODR',
};

// ── Custom bar-chart tooltip ───────────────────────────────────────────────
const BarTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="tooltip-label">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="tooltip-row" style={{ color: p.fill }}>
          <span className="tooltip-dot" style={{ background: p.fill }} />
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

// ── Custom pie-chart tooltip ───────────────────────────────────────────────
const PieTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { name, value, payload: inner } = payload[0];
  return (
    <div className="chart-tooltip">
      <p className="tooltip-row" style={{ color: inner.fill }}>
        <span className="tooltip-dot" style={{ background: inner.fill }} />
        {name}: <strong>{value} étudiants</strong>
      </p>
    </div>
  );
};

// ── Custom pie label ───────────────────────────────────────────────────────
const PieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central"
      fontSize={12} fontWeight={700}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

// ── Bar chart: one bar per category per stage ──────────────────────────────
export const StageBarChart = ({ stages, studentCounts }) => {
  // Build rows: one per unique stage-name across all categories
  const allStages = new Set();
  Object.values(stages).forEach(list => list.forEach(s => allStages.add(s)));

  if (allStages.size === 0) {
    return <div className="chart-empty">Aucune donnée de stage disponible.</div>;
  }

  const data = Array.from(allStages).map(stageName => {
    const row = { name: stageName };
    Object.keys(CATEGORY_LABELS).forEach(cat => {
      row[cat] = studentCounts[cat]?.[stageName] ?? 0;
    });
    return row;
  });

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} margin={{ top: 16, right: 16, left: 0, bottom: 40 }}
        barCategoryGap="30%" barGap={4}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
          angle={-35} textAnchor="end" interval={0} />
        <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
          axisLine={false} tickLine={false} />
        <Tooltip content={<BarTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Legend wrapperStyle={{ paddingTop: 8, fontSize: 13, color: 'var(--text-muted)' }} />
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <Bar key={key} dataKey={key} name={label}
            fill={CATEGORY_COLORS[key].bar} radius={[4, 4, 0, 0]} maxBarSize={40} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
};

// ── Donut chart: category totals ───────────────────────────────────────────
export const CategoryDonutChart = ({ totals }) => {
  const data = Object.entries(CATEGORY_LABELS)
    .map(([key, name]) => ({ name, value: totals[key] ?? 0, fill: CATEGORY_COLORS[key].bar }))
    .filter(d => d.value > 0);

  const total = data.reduce((s, d) => s + d.value, 0);

  if (data.length === 0) {
    return <div className="chart-empty">Aucune donnée disponible.</div>;
  }

  return (
    <div className="donut-wrap">
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={60} outerRadius={100}
            dataKey="value" labelLine={false} label={PieLabel}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.fill} />
            ))}
          </Pie>
          <Tooltip content={<PieTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-center-label">
        <span className="donut-total">{total}</span>
        <span className="donut-sub">total</span>
      </div>
      <div className="donut-legend">
        {data.map((d) => (
          <div key={d.name} className="donut-legend-item">
            <span className="donut-legend-dot" style={{ background: d.fill }} />
            <span className="donut-legend-name">{d.name}</span>
            <span className="donut-legend-val">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StageBarChart;
