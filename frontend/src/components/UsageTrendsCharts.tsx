import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailyTrendPoint } from '../types/dashboard';
import {
  formatCompactNumber,
  formatCurrency,
  formatDisplayDate,
  formatNumber,
  formatShortDate,
} from '../utils/formatters';

interface UsageTrendsChartsProps {
  trends: DailyTrendPoint[];
  selectedService: string;
}

const TOOLTIP_STYLE = {
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  fontSize: '12px',
  padding: '8px 10px',
  backgroundColor: '#ffffff',
};

export function UsageTrendsCharts({ trends, selectedService }: UsageTrendsChartsProps) {
  const scopeLabel = selectedService !== 'all' ? selectedService : 'All filtered services';

  const latest = trends[trends.length - 1];
  const peakError = trends.reduce(
    (max, pt) => (pt.errorRate > max ? pt.errorRate : max),
    0
  );
  const totalPeriodCost = trends.reduce((sum, pt) => sum + pt.costUsd, 0);

  return (
    <section aria-label="Usage Trends" className="space-y-4">
      <div>
        <span className="text-[11px] font-semibold tracking-wider text-indigo-600 uppercase">
          Telemetry Over Time
        </span>
        <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900">
          Usage Trends
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Daily metrics for <span className="font-medium text-slate-700">{scopeLabel}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 1. Daily Requests Trend */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-slate-900">
                Daily Requests
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">Request volume over time</p>
            </div>
            {latest && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-800 tabular-nums">
                {formatCompactNumber(latest.requests)} latest
              </span>
            )}
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  minTickGap={28}
                />
                <YAxis
                  tickFormatter={formatCompactNumber}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  width={54}
                />
                <Tooltip
                  formatter={(value: number) => [formatNumber(value), 'Requests']}
                  labelFormatter={(label: string) => formatDisplayDate(label)}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Area
                  type="monotone"
                  dataKey="requests"
                  name="Requests"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  fill="#4f46e5"
                  fillOpacity={0.08}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Daily Error Rate Trend */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-slate-900">
                Daily Error Rate
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">Percentage of failed requests</p>
            </div>
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 tabular-nums">
              {peakError.toFixed(2)}% peak
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  minTickGap={28}
                />
                <YAxis
                  tickFormatter={(v: number) => `${v}%`}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  width={48}
                />
                <Tooltip
                  formatter={(value: number) => [`${value.toFixed(2)}%`, 'Error Rate']}
                  labelFormatter={(label: string) => formatDisplayDate(label)}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Line
                  type="monotone"
                  dataKey="errorRate"
                  name="Error Rate (%)"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0, fill: '#ef4444' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Daily Infrastructure Cost Trend */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-slate-900">
                Infrastructure Cost
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">Daily valid spend in USD</p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-800 tabular-nums">
              {formatCurrency(totalPeriodCost)}
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  minTickGap={28}
                />
                <YAxis
                  tickFormatter={(v: number) => `$${v}`}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  width={54}
                />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), 'Cost (USD)']}
                  labelFormatter={(label: string) => formatDisplayDate(label)}
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Bar
                  dataKey="costUsd"
                  name="Cost (USD)"
                  fill="#3b82f6"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
