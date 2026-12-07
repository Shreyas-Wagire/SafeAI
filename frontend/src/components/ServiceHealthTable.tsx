import type { HealthStatus, ServiceStats } from '../types/dashboard';
import { formatCurrency, formatNumber } from '../utils/formatters';

interface ServiceHealthTableProps {
  services: ServiceStats[];
  selectedService: string;
  onSelectService: (service: string) => void;
}

const STATUS_STYLES: Record<
  HealthStatus,
  { badge: string; dot: string }
> = {
  Healthy: {
    badge: 'bg-emerald-50 text-emerald-700',
    dot: 'bg-emerald-500',
  },
  Warning: {
    badge: 'bg-amber-50 text-amber-800',
    dot: 'bg-amber-500',
  },
  Critical: {
    badge: 'bg-red-50 text-red-700',
    dot: 'bg-red-500',
  },
};

export function ServiceHealthTable({
  services,
  selectedService,
  onSelectService,
}: ServiceHealthTableProps) {
  return (
    <section
      aria-label="Service Health Overview"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-5">
        <div>
          <span className="text-[11px] font-semibold tracking-wider text-indigo-600 uppercase">
            Service Inventory
          </span>
          <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900">
            Service Health Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Select a service row to isolate its telemetry across KPIs and charts
          </p>
        </div>
        {selectedService !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectService('all')}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200"
          >
            Clear selection
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
              <th scope="col" className="py-2.5 pr-4 pl-5">
                Service
              </th>
              <th scope="col" className="px-4 py-2.5">
                Region
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Total Requests
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Error Rate
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Avg P95 Latency
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Total Cost
              </th>
              <th scope="col" className="py-2.5 pr-5 pl-4 text-right">
                Health Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {services.map((svc) => {
              const status = STATUS_STYLES[svc.healthStatus];
              const isSelected = selectedService === svc.service;

              return (
                <tr
                  key={svc.service}
                  onClick={() =>
                    onSelectService(isSelected ? 'all' : svc.service)
                  }
                  className={`group cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/50 hover:bg-indigo-50/80'
                      : 'hover:bg-slate-50/80'
                  }`}
                >
                  <td className="py-3 pr-4 pl-5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-0.5 rounded-full transition-opacity ${
                          isSelected
                            ? 'bg-indigo-600 opacity-100'
                            : 'bg-slate-300 opacity-0 group-hover:opacity-100'
                        }`}
                      />
                      <div>
                        <div className="font-mono text-sm font-semibold text-slate-900">
                          {svc.service}
                        </div>
                        <div className="text-xs text-slate-500">{svc.healthSummary}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-slate-500">
                    {svc.region}
                  </td>
                  <td className="px-4 py-3.5 text-right text-sm font-medium whitespace-nowrap text-slate-900 tabular-nums">
                    {formatNumber(svc.totalRequests)}
                  </td>
                  <td
                    className={`px-4 py-3.5 text-right text-sm font-medium whitespace-nowrap tabular-nums ${
                      svc.errorRate >= 1.2
                        ? 'text-red-600'
                        : svc.errorRate >= 0.7
                        ? 'text-amber-700'
                        : 'text-slate-800'
                    }`}
                  >
                    {svc.errorRate.toFixed(2)}%
                  </td>
                  <td className="px-4 py-3.5 text-right text-sm font-medium whitespace-nowrap text-slate-800 tabular-nums">
                    {svc.averageP95LatencyMs !== null
                      ? `${formatNumber(svc.averageP95LatencyMs)} ms`
                      : 'N/A'}
                  </td>
                  <td className="px-4 py-3.5 text-right text-sm font-medium whitespace-nowrap text-slate-900 tabular-nums">
                    {formatCurrency(svc.totalCostUsd)}
                  </td>
                  <td className="py-3 pr-5 pl-4 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                      {svc.healthStatus}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
