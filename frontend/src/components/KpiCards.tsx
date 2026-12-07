import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Gauge,
} from 'lucide-react';
import type { KpiSummary } from '../types/dashboard';
import { formatCurrency, formatNumber } from '../utils/formatters';

interface KpiCardsProps {
  kpis: KpiSummary;
}

export function KpiCards({ kpis }: KpiCardsProps) {
  const changePct = kpis.requestsChangePct;
  const isPositiveChange = changePct !== null && changePct >= 0;

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Total Requests */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Total Requests
          </h3>
          <Activity className="h-4 w-4 text-slate-400" />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-bold tracking-tight text-slate-950 tabular-nums">
            {formatNumber(kpis.totalRequests)}
          </p>
          {changePct !== null && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums ${
                isPositiveChange
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-100 text-slate-700'
              }`}
            >
              {isPositiveChange ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {Math.abs(changePct).toFixed(1)}%
            </span>
          )}
        </div>
        <p className="mt-2.5 text-xs font-normal text-slate-500 tabular-nums">
          {changePct !== null ? kpis.comparisonLabel : `${kpis.recordCount} daily records`}
        </p>
      </div>

      {/* Overall Error Rate */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Overall Error Rate
          </h3>
          <AlertTriangle
            className={`h-4 w-4 ${
              kpis.isErrorRateConcerning ? 'text-red-600' : 'text-slate-400'
            }`}
          />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p
            className={`text-3xl font-bold tracking-tight tabular-nums ${
              kpis.isErrorRateConcerning ? 'text-red-600' : 'text-slate-950'
            }`}
          >
            {kpis.overallErrorRate.toFixed(2)}%
          </p>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              kpis.isErrorRateConcerning
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                kpis.isErrorRateConcerning ? 'bg-red-600' : 'bg-emerald-600'
              }`}
            />
            {kpis.isErrorRateConcerning ? 'Elevated' : 'Healthy'}
          </span>
        </div>
        <p className="mt-2.5 text-xs font-normal text-slate-500 tabular-nums">
          {formatNumber(kpis.totalErrors)} failed requests
        </p>
      </div>

      {/* Total Infrastructure Cost */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Infrastructure Cost
          </h3>
          <DollarSign className="h-4 w-4 text-slate-400" />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-bold tracking-tight text-slate-950 tabular-nums">
            {formatCurrency(kpis.totalInfrastructureCost)}
          </p>
        </div>
        <p className="mt-2.5 text-xs font-normal text-slate-500 tabular-nums">
          {kpis.excludedNegativeCostCount > 0
            ? `${kpis.excludedNegativeCostCount} invalid negative record excluded`
            : 'Valid USD spend across period'}
        </p>
      </div>

      {/* Average P95 Latency */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Average P95 Latency
          </h3>
          <Gauge className="h-4 w-4 text-slate-400" />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-bold tracking-tight text-slate-950 tabular-nums">
            {kpis.averageP95LatencyMs !== null
              ? `${formatNumber(kpis.averageP95LatencyMs)} ms`
              : 'N/A'}
          </p>
        </div>
        <p className="mt-2.5 text-xs font-normal text-slate-500 tabular-nums">
          {kpis.missingLatencyCount > 0
            ? `${kpis.missingLatencyCount} null measurements excluded`
            : 'Mean across valid P95 readings'}
        </p>
      </div>
    </section>
  );
}
