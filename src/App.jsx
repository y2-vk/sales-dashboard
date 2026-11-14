import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { orders } from './data/sales.js';
import {
  filterMonths,
  kpis,
  lastMonths,
  periodComparison,
  revenueByCategory,
  revenueByChannel,
  revenueByMonth,
  topProducts,
} from './lib/aggregate.js';

const RANGES = [
  { label: '3 months', months: 3 },
  { label: '6 months', months: 6 },
  { label: '12 months', months: 12 },
];

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const BAR_COLOURS = ['#2f6feb', '#4f8ef7', '#7aa9fb', '#a5c4fd', '#cbdffd'];

function Kpi({ label, value, delta, invert = false }) {
  const good = invert ? delta <= 0 : delta >= 0;
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      {Number.isFinite(delta) && (
        <span className={`kpi-delta ${good ? 'good' : 'bad'}`}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}% vs previous
        </span>
      )}
    </div>
  );
}

function monthLabel(month) {
  const [year, m] = month.split('-');
  return new Date(Number(year), Number(m) - 1, 1).toLocaleString('en-US', { month: 'short' });
}

export default function App() {
  const [rangeSize, setRangeSize] = useState(6);

  const months = useMemo(() => lastMonths(orders, rangeSize), [rangeSize]);
  const scoped = useMemo(() => filterMonths(orders, months), [months]);
  const comparison = useMemo(() => periodComparison(orders, months), [months]);
  const monthly = useMemo(() => revenueByMonth(scoped), [scoped]);
  const byCategory = useMemo(() => revenueByCategory(scoped), [scoped]);
  const byChannel = useMemo(() => revenueByChannel(scoped), [scoped]);
  const products = useMemo(() => topProducts(scoped, 5), [scoped]);
  const totals = kpis(scoped);

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>Sales dashboard</h1>
          <p className="subtitle">
            {months[0]} to {months[months.length - 1]} · {totals.orders} orders · net of refunds
          </p>
        </div>
        <div className="range-picker" role="group" aria-label="Date range">
          {RANGES.map((range) => (
            <button
              key={range.months}
              type="button"
              className={range.months === rangeSize ? 'active' : ''}
              aria-pressed={range.months === rangeSize}
              onClick={() => setRangeSize(range.months)}
            >
              {range.label}
            </button>
          ))}
        </div>
      </header>

      <section className="kpis" aria-label="Key figures">
        <Kpi label="Revenue" value={money.format(comparison.current.revenue)} delta={comparison.deltas.revenue} />
        <Kpi label="Orders" value={comparison.current.orders.toLocaleString('en-US')} delta={comparison.deltas.orders} />
        <Kpi
          label="Average order"
          value={money.format(comparison.current.averageOrderValue)}
          delta={comparison.deltas.averageOrderValue}
        />
        <Kpi
          label="Refund rate"
          value={`${comparison.current.refundRate.toFixed(1)}%`}
          delta={comparison.deltas.refundRate}
          invert
        />
      </section>

      <section className="panel wide">
        <div className="panel-head">
          <h2>Revenue by month</h2>
          <span className="panel-note">Hover a point for orders and average order value</span>
        </div>
        <div className="chart">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={monthly} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2f6feb" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#2f6feb" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3e6ec" vertical={false} />
              <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} />
              <YAxis
                tickFormatter={(value) => `$${compact.format(value)}`}
                tickLine={false}
                axisLine={false}
                width={54}
              />
              <Tooltip
                formatter={(value, name, props) => [
                  name === 'revenue' ? money.format(value) : value,
                  name === 'revenue' ? 'Revenue' : name === 'orders' ? 'Orders' : name,
                ]}
                labelFormatter={(label, payload) =>
                  payload?.[0]
                    ? `${label} · ${payload[0].payload.orders} orders · ${money.format(
                        payload[0].payload.revenue / payload[0].payload.orders
                      )} average`
                    : label
                }
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#2f6feb"
                strokeWidth={2}
                fill="url(#revenueFill)"
                isAnimationActive={false}
                dot={{ r: 3, strokeWidth: 2 }}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-head">
            <h2>Revenue by category</h2>
          </div>
          <div className="chart">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={byCategory} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e6ec" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(value) => `$${compact.format(value)}`}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis type="category" dataKey="category" width={78} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [money.format(value), 'Revenue']} />
                <Bar dataKey="revenue" radius={[0, 6, 6, 0]} isAnimationActive={false}>
                  {byCategory.map((entry, index) => (
                    <Cell key={entry.category} fill={BAR_COLOURS[index % BAR_COLOURS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Where the money comes from</h2>
          </div>
          <ul className="channel-list">
            {byChannel.map((channel) => (
              <li key={channel.channel}>
                <div className="channel-row">
                  <span>{channel.channel}</span>
                  <span className="channel-value">{money.format(channel.revenue)}</span>
                </div>
                <div className="channel-bar" aria-hidden="true">
                  <span style={{ width: `${channel.share}%` }} />
                </div>
                <span className="channel-share">{channel.share.toFixed(0)}% of revenue</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel wide">
        <div className="panel-head">
          <h2>Top products</h2>
          <span className="panel-note">By revenue in the selected range</span>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Category</th>
              <th scope="col" className="num">Units</th>
              <th scope="col" className="num">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={`${product.category}-${product.product}`}>
                <td>{product.product}</td>
                <td>{product.category}</td>
                <td className="num">{product.units}</td>
                <td className="num">{money.format(product.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="footer">
        <p>
          Sample data: {orders.length} orders over 12 months. Figures exclude refunded orders.
        </p>
      </footer>
    </div>
  );
}
