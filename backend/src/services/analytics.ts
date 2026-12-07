import type {
  AttentionCard,
  CleanedUsageRecord,
  DailyTrendPoint,
  HealthStatus,
  KpiSummary,
  OperationalInsights,
  ServiceStats,
  UsageQueryFilters,
} from '../types/usage.js';

export function filterRecords(
  records: CleanedUsageRecord[],
  filters: UsageQueryFilters
): CleanedUsageRecord[] {
  const normalizedService = filters.service?.trim().toLowerCase();
  const normalizedSearch = filters.search?.trim().toLowerCase();
  const startDate = filters.startDate?.trim();
  const endDate = filters.endDate?.trim();

  return records.filter((r) => {
    if (normalizedService && normalizedService !== 'all' && r.service !== normalizedService) {
      return false;
    }
    if (normalizedSearch && !r.service.includes(normalizedSearch)) {
      return false;
    }
    if (startDate && r.date < startDate) {
      return false;
    }
    if (endDate && r.date > endDate) {
      return false;
    }
    return true;
  });
}

function addDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function diffDaysInclusive(startStr: string, endStr: string): number {
  const [y1, m1, d1] = startStr.split('-').map(Number);
  const [y2, m2, d2] = endStr.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.max(1, Math.round((t2 - t1) / 86_400_000) + 1);
}

export function computeKpiSummary(
  filteredRecords: CleanedUsageRecord[],
  allRecords: CleanedUsageRecord[],
  filters: UsageQueryFilters
): KpiSummary {
  let totalRequests = 0;
  let totalErrors = 0;
  let totalInfrastructureCost = 0;
  let excludedNegativeCostCount = 0;
  let latencySum = 0;
  let latencyCount = 0;
  let missingLatencyCount = 0;

  let minDate: string | null = null;
  let maxDate: string | null = null;

  for (const r of filteredRecords) {
    totalRequests += r.requests;
    totalErrors += r.errors;

    if (r.cost_usd !== null && r.cost_usd >= 0) {
      totalInfrastructureCost += r.cost_usd;
    } else if (r.flags.negativeCostFlagged) {
      excludedNegativeCostCount++;
    }

    if (r.p95_ms !== null) {
      latencySum += r.p95_ms;
      latencyCount++;
    } else {
      missingLatencyCount++;
    }

    if (!minDate || r.date < minDate) minDate = r.date;
    if (!maxDate || r.date > maxDate) maxDate = r.date;
  }

  const overallErrorRate =
    totalRequests > 0 ? Number(((totalErrors / totalRequests) * 100).toFixed(2)) : 0;
  const averageP95LatencyMs =
    latencyCount > 0 ? Math.round(latencySum / latencyCount) : null;

  // Previous equivalent period comparison
  let previousPeriodRequests: number | null = null;
  let requestsChangePct: number | null = null;
  let comparisonLabel = 'vs prior equivalent period';

  if (minDate && maxDate) {
    const windowDays = diffDaysInclusive(minDate, maxDate);
    const prevEnd = addDays(minDate, -1);
    const prevStart = addDays(minDate, -windowDays);

    const priorScope = filterRecords(allRecords, {
      service: filters.service,
      search: filters.search,
      startDate: prevStart,
      endDate: prevEnd,
    });

    if (priorScope.length > 0) {
      previousPeriodRequests = priorScope.reduce((acc, r) => acc + r.requests, 0);
      comparisonLabel = `vs prior ${windowDays}d (${prevStart} to ${prevEnd})`;
    } else {
      // When viewing the full dataset (no prior dates exist), compare second half vs first half
      const uniqueDates = Array.from(new Set(filteredRecords.map((r) => r.date))).sort();
      if (uniqueDates.length >= 4) {
        const midIdx = Math.floor(uniqueDates.length / 2);
        const firstHalfDates = new Set(uniqueDates.slice(0, midIdx));
        const secondHalfDates = new Set(uniqueDates.slice(midIdx));
        const firstHalfReq = filteredRecords
          .filter((r) => firstHalfDates.has(r.date))
          .reduce((acc, r) => acc + r.requests, 0);
        const secondHalfReq = filteredRecords
          .filter((r) => secondHalfDates.has(r.date))
          .reduce((acc, r) => acc + r.requests, 0);

        if (firstHalfReq > 0) {
          previousPeriodRequests = firstHalfReq;
          requestsChangePct = Number(
            (((secondHalfReq - firstHalfReq) / firstHalfReq) * 100).toFixed(1)
          );
          comparisonLabel = `2nd half vs 1st half (${secondHalfDates.size}d vs ${firstHalfDates.size}d)`;
        }
      }
    }

    if (
      previousPeriodRequests !== null &&
      requestsChangePct === null &&
      previousPeriodRequests > 0
    ) {
      requestsChangePct = Number(
        (((totalRequests - previousPeriodRequests) / previousPeriodRequests) * 100).toFixed(1)
      );
    }
  }

  return {
    totalRequests,
    previousPeriodRequests,
    requestsChangePct,
    comparisonLabel,
    totalErrors,
    overallErrorRate,
    isErrorRateConcerning: overallErrorRate >= 0.75,
    totalInfrastructureCost: Number(totalInfrastructureCost.toFixed(2)),
    excludedNegativeCostCount,
    averageP95LatencyMs,
    missingLatencyCount,
    recordCount: filteredRecords.length,
    dateRange: {
      start: minDate,
      end: maxDate,
    },
  };
}

function avgLatency(records: CleanedUsageRecord[]): number | null {
  let sum = 0;
  let count = 0;
  for (const r of records) {
    if (r.p95_ms !== null) {
      sum += r.p95_ms;
      count++;
    }
  }
  return count > 0 ? Math.round(sum / count) : null;
}

function calcErrorRate(records: CleanedUsageRecord[]): number | null {
  const req = records.reduce((s, r) => s + r.requests, 0);
  const err = records.reduce((s, r) => s + r.errors, 0);
  if (req === 0) return null;
  return Number(((err / req) * 100).toFixed(2));
}

function classifyServiceHealth(
  overallErrorRate: number,
  averageP95LatencyMs: number | null,
  recentErrorRate: number | null,
  baselineErrorRate: number | null,
  recentP95Ms: number | null,
  baselineP95Ms: number | null
): { status: HealthStatus; summary: string } {
  const errorSpikeRatio =
    recentErrorRate !== null && baselineErrorRate !== null && baselineErrorRate > 0
      ? recentErrorRate / baselineErrorRate
      : 1;
  const latencySpikeRatio =
    recentP95Ms !== null && baselineP95Ms !== null && baselineP95Ms > 0
      ? recentP95Ms / baselineP95Ms
      : 1;

  if (
    overallErrorRate >= 1.2 ||
    (recentErrorRate !== null && recentErrorRate >= 2.0) ||
    (latencySpikeRatio >= 2.0 && recentP95Ms !== null && recentP95Ms >= 700)
  ) {
    const reasons: string[] = [];
    if (recentErrorRate !== null && recentErrorRate >= 2.0) {
      reasons.push(`recent error rate ${recentErrorRate.toFixed(2)}%`);
    } else if (overallErrorRate >= 1.2) {
      reasons.push(`error rate ${overallErrorRate.toFixed(2)}%`);
    }
    if (latencySpikeRatio >= 2.0 && recentP95Ms !== null) {
      reasons.push(`P95 latency surged ${latencySpikeRatio.toFixed(1)}x to ${recentP95Ms}ms`);
    }
    return {
      status: 'Critical',
      summary: reasons.join('; ') || 'Critical error or latency degradation',
    };
  }

  if (
    overallErrorRate >= 0.7 ||
    (averageP95LatencyMs !== null && averageP95LatencyMs >= 450) ||
    errorSpikeRatio >= 1.5 ||
    latencySpikeRatio >= 1.5
  ) {
    const reasons: string[] = [];
    if (overallErrorRate >= 0.7) {
      reasons.push(`elevated error rate (${overallErrorRate.toFixed(2)}%)`);
    }
    if (averageP95LatencyMs !== null && averageP95LatencyMs >= 450) {
      reasons.push(`high avg P95 (${averageP95LatencyMs}ms)`);
    }
    if (errorSpikeRatio >= 1.5 && recentErrorRate !== null) {
      reasons.push(`error rate trending up (${recentErrorRate.toFixed(2)}%)`);
    }
    return {
      status: 'Warning',
      summary: reasons.join('; ') || 'Elevated latency or error rate',
    };
  }

  return {
    status: 'Healthy',
    summary: 'Operating within normal thresholds',
  };
}

export function computeServiceStats(records: CleanedUsageRecord[]): ServiceStats[] {
  const byService = new Map<string, CleanedUsageRecord[]>();
  for (const r of records) {
    const list = byService.get(r.service) ?? [];
    list.push(r);
    byService.set(r.service, list);
  }

  const results: ServiceStats[] = [];

  for (const [service, svcRecords] of byService.entries()) {
    const sorted = [...svcRecords].sort((a, b) => a.date.localeCompare(b.date));
    const totalRequests = sorted.reduce((s, r) => s + r.requests, 0);
    const totalErrors = sorted.reduce((s, r) => s + r.errors, 0);
    const errorRate =
      totalRequests > 0 ? Number(((totalErrors / totalRequests) * 100).toFixed(2)) : 0;
    const averageP95LatencyMs = avgLatency(sorted);
    const totalCostUsd = Number(
      sorted
        .reduce((s, r) => s + (r.cost_usd !== null && r.cost_usd >= 0 ? r.cost_usd : 0), 0)
        .toFixed(2)
    );
    const region = sorted[0]?.region ?? 'unknown';

    // Compare recent window (last ~25% of days, min 3, max 7) vs earlier baseline
    const windowSize = sorted.length >= 8 ? Math.min(7, Math.max(3, Math.floor(sorted.length / 4))) : 0;
    const baselineSlice = windowSize > 0 ? sorted.slice(0, sorted.length - windowSize) : [];
    const recentSlice = windowSize > 0 ? sorted.slice(sorted.length - windowSize) : [];

    const recentErrorRate = windowSize > 0 ? calcErrorRate(recentSlice) : null;
    const baselineErrorRate = windowSize > 0 ? calcErrorRate(baselineSlice) : null;
    const recentP95Ms = windowSize > 0 ? avgLatency(recentSlice) : null;
    const baselineP95Ms = windowSize > 0 ? avgLatency(baselineSlice) : null;

    const health = classifyServiceHealth(
      errorRate,
      averageP95LatencyMs,
      recentErrorRate,
      baselineErrorRate,
      recentP95Ms,
      baselineP95Ms
    );

    results.push({
      service,
      region,
      totalRequests,
      totalErrors,
      errorRate,
      averageP95LatencyMs,
      totalCostUsd,
      healthStatus: health.status,
      healthSummary: health.summary,
      recentErrorRate,
      baselineErrorRate,
      recentP95Ms,
      baselineP95Ms,
      recordCount: sorted.length,
    });
  }

  const severityOrder: Record<HealthStatus, number> = {
    Critical: 0,
    Warning: 1,
    Healthy: 2,
  };

  results.sort((a, b) => {
    const sevDiff = severityOrder[a.healthStatus] - severityOrder[b.healthStatus];
    return sevDiff !== 0 ? sevDiff : b.totalCostUsd - a.totalCostUsd;
  });

  return results;
}

export function computeDailyTrends(records: CleanedUsageRecord[]): DailyTrendPoint[] {
  const byDate = new Map<string, CleanedUsageRecord[]>();
  for (const r of records) {
    const list = byDate.get(r.date) ?? [];
    list.push(r);
    byDate.set(r.date, list);
  }

  const dates = Array.from(byDate.keys()).sort();
  return dates.map((date) => {
    const dayRecords = byDate.get(date)!;
    const requests = dayRecords.reduce((s, r) => s + r.requests, 0);
    const errors = dayRecords.reduce((s, r) => s + r.errors, 0);
    const errorRate = requests > 0 ? Number(((errors / requests) * 100).toFixed(2)) : 0;
    const costUsd = Number(
      dayRecords
        .reduce((s, r) => s + (r.cost_usd !== null && r.cost_usd >= 0 ? r.cost_usd : 0), 0)
        .toFixed(2)
    );
    const averageP95LatencyMs = avgLatency(dayRecords);

    return {
      date,
      requests,
      errors,
      errorRate,
      costUsd,
      averageP95LatencyMs,
    };
  });
}

export function computeOperationalInsights(records: CleanedUsageRecord[]): OperationalInsights {
  const serviceStats = computeServiceStats(records);
  const totalCostAll = serviceStats.reduce((s, svc) => s + svc.totalCostUsd, 0);

  let highestCostService: OperationalInsights['highestCostService'] = null;
  if (serviceStats.length > 0) {
    const topCost = [...serviceStats].sort((a, b) => b.totalCostUsd - a.totalCostUsd)[0];
    highestCostService = {
      service: topCost.service,
      totalCostUsd: topCost.totalCostUsd,
      sharePct:
        totalCostAll > 0 ? Number(((topCost.totalCostUsd / totalCostAll) * 100).toFixed(1)) : 0,
    };
  }

  const attentionCards: AttentionCard[] = [];

  // 1. Detect degrading services (error rate and/or latency surge)
  for (const svc of serviceStats) {
    const hasErrorSurge =
      svc.recentErrorRate !== null &&
      svc.baselineErrorRate !== null &&
      svc.baselineErrorRate > 0 &&
      svc.recentErrorRate / svc.baselineErrorRate >= 1.75 &&
      svc.recentErrorRate >= 1.2;

    const hasLatencySurge =
      svc.recentP95Ms !== null &&
      svc.baselineP95Ms !== null &&
      svc.baselineP95Ms > 0 &&
      svc.recentP95Ms / svc.baselineP95Ms >= 1.75;

    if (hasErrorSurge || hasLatencySurge || svc.healthStatus === 'Critical') {
      const symptoms: string[] = [];
      const metrics: Array<{ label: string; value: string }> = [];

      if (svc.baselineErrorRate !== null && svc.recentErrorRate !== null) {
        const mult = (svc.recentErrorRate / Math.max(svc.baselineErrorRate, 0.01)).toFixed(1);
        symptoms.push(
          `Error rate climbed from ${svc.baselineErrorRate.toFixed(2)}% baseline to ${svc.recentErrorRate.toFixed(2)}% in the recent window (${mult}x increase).`
        );
        metrics.push({
          label: 'Recent Error Rate',
          value: `${svc.recentErrorRate.toFixed(2)}% (was ${svc.baselineErrorRate.toFixed(2)}%)`,
        });
      }

      if (svc.baselineP95Ms !== null && svc.recentP95Ms !== null) {
        const mult = (svc.recentP95Ms / Math.max(svc.baselineP95Ms, 1)).toFixed(1);
        symptoms.push(
          `P95 latency increased from ${svc.baselineP95Ms}ms baseline to ${svc.recentP95Ms}ms (${mult}x slower).`
        );
        metrics.push({
          label: 'Recent Avg P95',
          value: `${svc.recentP95Ms}ms (was ${svc.baselineP95Ms}ms)`,
        });
      }

      metrics.push({
        label: 'Total Errors',
        value: svc.totalErrors.toLocaleString('en-US'),
      });
      metrics.push({
        label: 'Period Spend',
        value: `$${svc.totalCostUsd.toFixed(2)}`,
      });

      attentionCards.push({
        id: `degradation-${svc.service}`,
        service: svc.service,
        severity: svc.healthStatus === 'Critical' ? 'critical' : 'warning',
        title: `${svc.service} shows severe late-period degradation`,
        whatChanged:
          hasErrorSurge && hasLatencySurge
            ? 'Both error rate and P95 tail latency rose sharply in the most recent days compared to earlier baseline.'
            : hasErrorSurge
            ? 'Error rate rose sharply in the most recent days compared to earlier baseline.'
            : 'P95 latency rose sharply in the most recent days compared to earlier baseline.',
        supportingMetrics: metrics,
        observedSymptoms: symptoms,
        possibleExplanations: [
          'Possible index bloat, unoptimized query plan, or downstream dependency timeout (hypothesis — requires trace/log verification).',
          'Possible recent deployment or configuration change affecting concurrency or memory pressure.',
        ],
        suggestedInvestigation: `Inspect ${svc.service} error logs, slow query/endpoint traces, and recent deployments in ${svc.region} during the degraded window.`,
      });
    }
  }

  // 2. Detect unusual daily spikes in requests or errors per service
  const byService = new Map<string, CleanedUsageRecord[]>();
  for (const r of records) {
    const list = byService.get(r.service) ?? [];
    list.push(r);
    byService.set(r.service, list);
  }

  for (const [service, svcRecords] of byService.entries()) {
    if (svcRecords.length < 5) continue;
    const avgErr = svcRecords.reduce((s, r) => s + r.errors, 0) / svcRecords.length;
    const peakErrRecord = [...svcRecords].sort((a, b) => b.errors - a.errors)[0];

    if (
      peakErrRecord &&
      avgErr > 0 &&
      peakErrRecord.errors >= avgErr * 2.5 &&
      !attentionCards.some((c) => c.service === service)
    ) {
      attentionCards.push({
        id: `spike-${service}`,
        service,
        severity: 'warning',
        title: `Unusual error spike detected on ${service}`,
        whatChanged: `Errors peaked at ${peakErrRecord.errors.toLocaleString('en-US')} on ${peakErrRecord.date}, which is ${(peakErrRecord.errors / avgErr).toFixed(1)}x the service's daily average.`,
        supportingMetrics: [
          { label: 'Peak Date', value: peakErrRecord.date },
          { label: 'Peak Errors', value: peakErrRecord.errors.toLocaleString('en-US') },
          { label: 'Daily Avg Errors', value: Math.round(avgErr).toLocaleString('en-US') },
        ],
        observedSymptoms: [
          `Single-day error count (${peakErrRecord.errors.toLocaleString('en-US')}) significantly exceeded the period mean (${Math.round(avgErr).toLocaleString('en-US')}).`,
        ],
        possibleExplanations: [
          'Transient upstream outage, traffic burst, or rate-limit exhaustion on that date (hypothesis).',
        ],
        suggestedInvestigation: `Correlate ${peakErrRecord.date} incident logs for ${service} against traffic volume and upstream dependencies.`,
      });
    }
  }

  // 3. Highest cost service insight
  if (highestCostService && serviceStats.length > 1) {
    attentionCards.push({
      id: `cost-${highestCostService.service}`,
      service: highestCostService.service,
      severity: 'info',
      title: `${highestCostService.service} is the highest-cost service`,
      whatChanged: `Accounts for ${highestCostService.sharePct}% of total valid infrastructure spend ($${highestCostService.totalCostUsd.toFixed(2)}).`,
      supportingMetrics: [
        { label: 'Total Spend', value: `$${highestCostService.totalCostUsd.toFixed(2)}` },
        { label: 'Share of Total', value: `${highestCostService.sharePct}%` },
      ],
      observedSymptoms: [
        `Highest cumulative infrastructure cost among ${serviceStats.length} active services in the selected period.`,
      ],
      possibleExplanations: [
        'High request volume or compute-intensive workload relative to other services.',
      ],
      suggestedInvestigation: `Review instance sizing, caching hit rates, and unit cost per 1M requests for ${highestCostService.service}.`,
    });
  }

  return {
    attentionCards,
    highestCostService,
  };
}
