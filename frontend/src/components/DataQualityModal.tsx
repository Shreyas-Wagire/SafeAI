import { X } from 'lucide-react';
import type { DataQualitySummary } from '../types/dashboard';

interface DataQualityModalProps {
  summary: DataQualitySummary;
  onClose: () => void;
}

export function DataQualityModal({ summary, onClose }: DataQualityModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-quality-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-300 bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="data-quality-title" className="text-sm font-semibold text-slate-900">
              Data Quality &amp; Normalization Audit
            </h2>
            <p className="text-xs text-slate-500">
              Automated cleaning applied to service-usage.json without mutating source data
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[calc(85vh-68px)] overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Original Records</div>
              <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                {summary.originalRecordCount}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-3">
              <div className="text-[11px] font-medium text-emerald-700">Valid Records</div>
              <div className="mt-1 text-lg font-semibold text-emerald-800 tabular-nums">
                {summary.validRecordCount}
              </div>
            </div>
            <div className="rounded-xl bg-amber-50/70 p-3">
              <div className="text-[11px] font-medium text-amber-700">Duplicates Removed</div>
              <div className="mt-1 text-lg font-semibold text-amber-800 tabular-nums">
                {summary.duplicateRecordsRemoved}
              </div>
            </div>
            <div className="rounded-xl bg-red-50/70 p-3">
              <div className="text-[11px] font-medium text-red-700">Invalid Values Flagged</div>
              <div className="mt-1 text-lg font-semibold text-red-800 tabular-nums">
                {summary.invalidValuesFlagged}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Missing Measurements</div>
              <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                {summary.missingMeasurements}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">Normalized / Sorted</div>
              <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                {summary.normalizedServiceNames + summary.unsortedRecordsFixed}
              </div>
            </div>
          </div>

          <h3 className="mt-5 mb-2.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            Audit Log ({summary.issues.length} events)
          </h3>
          <ul className="space-y-1.5">
            {summary.issues.map((issue, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs text-slate-700"
              >
                <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 ring-1 ring-slate-200/80">
                  {issue.type}
                </span>
                <span className="leading-relaxed">{issue.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
