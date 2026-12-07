import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Database, Inbox } from 'lucide-react';
import { fetchDashboardData } from './api/client';
import { DataQualityModal } from './components/DataQualityModal';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { KpiCards } from './components/KpiCards';
import { OperationalInsights } from './components/OperationalInsights';
import { ServiceHealthTable } from './components/ServiceHealthTable';
import { UsageTrendsCharts } from './components/UsageTrendsCharts';
import type {
  DashboardFilters,
  UsageServicesResponse,
  UsageSummaryResponse,
} from './types/dashboard';

export default function App() {
  const [filters, setFilters] = useState<DashboardFilters>({
    service: 'all',
    startDate: '',
    endDate: '',
    search: '',
  });
  const [fullDateRange, setFullDateRange] = useState<{ min: string; max: string }>({
    min: '',
    max: '',
  });
  const [availableServices, setAvailableServices] = useState<string[]>([]);
  const [summary, setSummary] = useState<UsageSummaryResponse | null>(null);
  const [servicesData, setServicesData] = useState<UsageServicesResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState<number>(0);
  const [showQualityModal, setShowQualityModal] = useState<boolean>(false);

  const loadData = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const { summary: sumRes, services: svcRes } = await fetchDashboardData(filters, signal);
        setSummary(sumRes);
        setServicesData(svcRes);
        setAvailableServices(sumRes.meta.availableServices);

        const min = sumRes.meta.fullDateRange.min ?? '';
        const max = sumRes.meta.fullDateRange.max ?? '';
        setFullDateRange({ min, max });

        setFilters((prev) => {
          if (!prev.startDate && !prev.endDate && min && max) {
            return { ...prev, startDate: min, endDate: max };
          }
          return prev;
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadData(controller.signal);
    return () => controller.abort();
  }, [loadData, refreshTick]);

  const handleResetFilters = () => {
    setFilters({
      service: 'all',
      startDate: fullDateRange.min,
      endDate: fullDateRange.max,
      search: '',
    });
  };

  const handleSelectService = (service: string) => {
    setFilters((prev) => ({ ...prev, service }));
  };

  const isEmpty = summary !== null && summary.kpis.recordCount === 0;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Header
        lastRefreshedAt={summary?.meta.lastRefreshedAt ?? null}
        isRefreshing={loading}
        onRefresh={() => setRefreshTick((t) => t + 1)}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <FilterBar
          filters={filters}
          availableServices={availableServices}
          minDate={fullDateRange.min}
          maxDate={fullDateRange.max}
          onChange={setFilters}
          onReset={handleResetFilters}
        />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold">Unable to load operational telemetry</p>
              <p className="mt-0.5 text-red-700">{error}</p>
            </div>
          </div>
        )}

        {loading && !summary && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        )}

        {!loading && !error && isEmpty && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <Inbox className="h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No usage records match the current filters
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Try expanding the date range or clearing the service search filter.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Reset Filters
            </button>
          </div>
        )}

        {summary && servicesData && !isEmpty && (
          <div className={`space-y-6 transition-opacity duration-150 ${loading ? 'opacity-65' : 'opacity-100'}`}>
            <KpiCards kpis={summary.kpis} />

            <OperationalInsights
              cards={summary.insights.attentionCards}
              selectedService={filters.service}
              onSelectService={handleSelectService}
            />

            <UsageTrendsCharts
              trends={summary.dailyTrends}
              selectedService={filters.service}
            />

            <ServiceHealthTable
              services={servicesData.services}
              selectedService={filters.service}
              onSelectService={handleSelectService}
            />

            <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-400">
              <span>OpsMonitor Telemetry</span>
              <button
                type="button"
                onClick={() => setShowQualityModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
              >
                <Database className="h-3 w-3 text-amber-500" />
                <span>
                  Data Quality Audit ({summary.dataQuality.validRecordCount}/
                  {summary.dataQuality.originalRecordCount} valid)
                </span>
              </button>
            </footer>
          </div>
        )}
      </main>

      {showQualityModal && summary?.dataQuality && (
        <DataQualityModal
          summary={summary.dataQuality}
          onClose={() => setShowQualityModal(false)}
        />
      )}
    </div>
  );
}
