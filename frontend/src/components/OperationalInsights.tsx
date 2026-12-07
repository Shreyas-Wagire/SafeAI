import { useState } from 'react';
import { ArrowRight, ArrowUpRight, SearchCheck, X } from 'lucide-react';
import type { AttentionCard } from '../types/dashboard';

interface OperationalInsightsProps {
  cards: AttentionCard[];
  selectedService: string;
  onSelectService: (service: string) => void;
}

const SEVERITY_STYLES = {
  critical: {
    badge: 'border border-red-200 bg-red-50 text-red-700',
    dot: 'bg-red-600',
    label: 'Critical',
  },
  warning: {
    badge: 'border border-amber-200 bg-amber-50 text-amber-800',
    dot: 'bg-amber-600',
    label: 'Warning',
  },
  info: {
    badge: 'border border-slate-200 bg-slate-100 text-slate-700',
    dot: 'bg-indigo-600',
    label: 'Cost Focus',
  },
} as const;

function formatCardTitle(title: string): string {
  if (!title) return '';
  return title.charAt(0).toUpperCase() + title.slice(1);
}

export function OperationalInsights({
  cards,
  selectedService,
  onSelectService,
}: OperationalInsightsProps) {
  const [activeCard, setActiveCard] = useState<AttentionCard | null>(null);

  if (cards.length === 0) {
    return null;
  }

  return (
    <section aria-label="Operational Insights" className="space-y-4">
      <div>
        <span className="text-[11px] font-semibold tracking-wider text-indigo-600 uppercase">
          Incident &amp; Spend Analysis
        </span>
        <h2 className="font-display mt-0.5 text-xl font-semibold tracking-tight text-slate-900">
          Actionable Insights
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Click any insight card to view observed symptoms, hypotheses, and investigation steps
        </p>
      </div>

      {/* Compact, High-Signal Summary Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {cards.map((card) => {
          const style = SEVERITY_STYLES[card.severity];
          const isSelected = selectedService === card.service;
          const highlightMetrics = card.supportingMetrics.slice(0, 2);

          return (
            <article
              key={card.id}
              onClick={() => setActiveCard(card)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveCard(card);
                }
              }}
              tabIndex={0}
              role="button"
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-colors hover:border-indigo-300 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-700">
                      {card.service}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${style.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                      {style.label}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectService(isSelected ? 'all' : card.service);
                    }}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <span>{isSelected ? 'Filtered' : 'Filter'}</span>
                    {!isSelected && <ArrowUpRight className="h-3 w-3 text-slate-400" />}
                  </button>
                </div>

                <h3 className="font-display mt-3.5 text-xl font-semibold tracking-tight text-slate-900">
                  {formatCardTitle(card.title)}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  {card.whatChanged}
                </p>

                {highlightMetrics.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {highlightMetrics.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                      >
                        <div className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                          {m.label}
                        </div>
                        <div className="mt-1 text-base font-semibold text-slate-900 tabular-nums">
                          {m.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs font-medium text-indigo-600">
                <span>View investigation details</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </article>
          );
        })}
      </div>

      {/* Investigation Details Popup Modal */}
      {activeCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="insight-modal-title"
          onClick={() => setActiveCard(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-300 bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-700">
                    {activeCard.service}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      SEVERITY_STYLES[activeCard.severity].badge
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        SEVERITY_STYLES[activeCard.severity].dot
                      }`}
                    />
                    {SEVERITY_STYLES[activeCard.severity].label}
                  </span>
                </div>
                <h3
                  id="insight-modal-title"
                  className="font-display text-xl font-semibold tracking-tight text-slate-900"
                >
                  {formatCardTitle(activeCard.title)}
                </h3>
                <p className="text-sm text-slate-500">{activeCard.whatChanged}</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveCard(null)}
                className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[calc(85vh-140px)] space-y-5 overflow-y-auto p-6">
              {activeCard.supportingMetrics.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {activeCard.supportingMetrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
                    >
                      <div className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                        {m.label}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 border-t border-slate-200 pt-5 sm:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold tracking-wider text-slate-800 uppercase">
                    Observed Symptoms
                  </h4>
                  <ul className="mt-2 space-y-2 text-sm leading-relaxed text-slate-700">
                    {activeCard.observedSymptoms.map((sym, idx) => (
                      <li key={idx}>• {sym}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    Possible Explanations (Unverified)
                  </h4>
                  <ul className="mt-2 space-y-2 text-sm leading-relaxed text-slate-500">
                    {activeCard.possibleExplanations.map((exp, idx) => (
                      <li key={idx}>• {exp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <SearchCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <p className="leading-relaxed">
                  <span className="font-semibold text-slate-900">Next step: </span>
                  {activeCard.suggestedInvestigation}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => {
                  onSelectService(
                    selectedService === activeCard.service ? 'all' : activeCard.service
                  );
                  setActiveCard(null);
                }}
                className="rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
              >
                {selectedService === activeCard.service
                  ? 'Show All Services'
                  : `Filter Dashboard to ${activeCard.service}`}
              </button>
              <button
                type="button"
                onClick={() => setActiveCard(null)}
                className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
