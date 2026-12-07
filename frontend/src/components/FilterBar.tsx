import { useRef } from 'react';
import { ArrowRight, Calendar, ChevronDown, Filter, RotateCcw, Search, X } from 'lucide-react';
import type { DashboardFilters } from '../types/dashboard';
import { formatDisplayDate } from '../utils/formatters';

interface FilterBarProps {
  filters: DashboardFilters;
  availableServices: string[];
  minDate: string;
  maxDate: string;
  onChange: (next: DashboardFilters) => void;
  onReset: () => void;
}

interface DatePillInputProps {
  id: string;
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (val: string) => void;
}

function DatePillInput({ id, label, value, min, max, onChange }: DatePillInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    const el = inputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback below if browser blocks showPicker
      }
    }
    el.focus();
    el.click();
  };

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={openPicker}
        aria-label={label}
        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium text-slate-700 tabular-nums transition-colors hover:bg-white/80 hover:text-slate-900 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
      >
        <Calendar className="h-3 w-3 text-slate-400" />
        <span>{value ? formatDisplayDate(value) : 'Select date'}</span>
      </button>
      <input
        ref={inputRef}
        id={id}
        aria-label={label}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        tabIndex={-1}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
    </div>
  );
}

export function FilterBar({
  filters,
  availableServices,
  minDate,
  maxDate,
  onChange,
  onReset,
}: FilterBarProps) {
  const hasActiveFilter =
    filters.service !== 'all' ||
    filters.search !== '' ||
    (minDate && filters.startDate !== minDate) ||
    (maxDate && filters.endDate !== maxDate);

  const isServiceFiltered = filters.service !== 'all';

  return (
    <section aria-label="Dashboard Filters" className="w-full">
      <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 lg:flex-row lg:items-center lg:gap-1.5 lg:rounded-full">
        {/* Service Pill Selector */}
        <div className="relative flex items-center lg:min-w-[180px]">
          <Filter
            className={`pointer-events-none absolute left-3.5 h-3.5 w-3.5 ${
              isServiceFiltered ? 'text-indigo-600' : 'text-slate-400'
            }`}
          />
          <select
            id="filter-service"
            aria-label="Filter by service"
            value={filters.service}
            onChange={(e) => onChange({ ...filters, service: e.target.value })}
            className={`w-full appearance-none rounded-full py-2 pr-8 pl-9 text-xs font-medium transition-colors focus:ring-2 focus:ring-indigo-500/20 focus:outline-none ${
              isServiceFiltered
                ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100/70'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <option value="all">All Services ({availableServices.length})</option>
            {availableServices.map((svc) => (
              <option key={svc} value={svc}>
                {svc}
              </option>
            ))}
          </select>
          {isServiceFiltered ? (
            <button
              type="button"
              onClick={() => onChange({ ...filters, service: 'all' })}
              className="absolute right-2.5 rounded-full p-0.5 text-indigo-500 transition-colors hover:bg-indigo-100 hover:text-indigo-700"
              aria-label="Clear service filter"
              title="Clear service filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400" />
          )}
        </div>

        <div className="hidden h-5 w-px bg-slate-200/80 lg:block" />

        {/* Search Pill Input */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            id="filter-search"
            aria-label="Search services by name"
            type="text"
            placeholder="Search service..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            className="w-full rounded-full bg-transparent py-2 pr-8 pl-9 text-xs font-medium text-slate-800 placeholder:text-slate-400 transition-colors hover:bg-slate-50 focus:bg-slate-50/90 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: '' })}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="hidden h-5 w-px bg-slate-200/80 lg:block" />

        {/* Unified Date Range Pill */}
        <div className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 transition-colors hover:bg-slate-100">
          <DatePillInput
            id="filter-start-date"
            label="Start date"
            value={filters.startDate}
            min={minDate || undefined}
            max={filters.endDate || maxDate || undefined}
            onChange={(val) => onChange({ ...filters, startDate: val })}
          />
          <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />
          <DatePillInput
            id="filter-end-date"
            label="End date"
            value={filters.endDate}
            min={filters.startDate || minDate || undefined}
            max={maxDate || undefined}
            onChange={(val) => onChange({ ...filters, endDate: val })}
          />
        </div>

        {/* Reset Pill Button */}
        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilter}
          className="inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </section>
  );
}
