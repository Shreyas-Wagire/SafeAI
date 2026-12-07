export interface RawUsageRecord {
  date?: unknown;
  service?: unknown;
  region?: unknown;
  requests?: unknown;
  errors?: unknown;
  p95_ms?: unknown;
  cost_usd?: unknown;
}

export interface CleanedUsageRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number | null;
  rawCostUsd: number | null;
  flags: {
    negativeCostFlagged: boolean;
    nullLatency: boolean;
    normalizedServiceName: boolean;
  };
}

export interface DataQualityIssue {
  type: 'duplicate_removed' | 'negative_cost' | 'null_latency' | 'service_name_normalized' | 'unsorted_date' | 'invalid_record';
  date?: string;
  service?: string;
  detail: string;
}

export interface DataQualitySummary {
  originalRecordCount: number;
  validRecordCount: number;
  duplicateRecordsRemoved: number;
  invalidValuesFlagged: number;
  missingMeasurements: number;
  normalizedServiceNames: number;
  unsortedRecordsFixed: number;
  issues: DataQualityIssue[];
}

export interface UsageQueryFilters {
  service?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export type HealthStatus = 'Healthy' | 'Warning' | 'Critical';

export interface KpiSummary {
  totalRequests: number;
  previousPeriodRequests: number | null;
  requestsChangePct: number | null;
  comparisonLabel: string;
  totalErrors: number;
  overallErrorRate: number;
  isErrorRateConcerning: boolean;
  totalInfrastructureCost: number;
  excludedNegativeCostCount: number;
  averageP95LatencyMs: number | null;
  missingLatencyCount: number;
  recordCount: number;
  dateRange: {
    start: string | null;
    end: string | null;
  };
}

export interface ServiceStats {
  service: string;
  region: string;
  totalRequests: number;
  totalErrors: number;
  errorRate: number;
  averageP95LatencyMs: number | null;
  totalCostUsd: number;
  healthStatus: HealthStatus;
  healthSummary: string;
  recentErrorRate: number | null;
  baselineErrorRate: number | null;
  recentP95Ms: number | null;
  baselineP95Ms: number | null;
  recordCount: number;
}

export interface DailyTrendPoint {
  date: string;
  requests: number;
  errors: number;
  errorRate: number;
  costUsd: number;
  averageP95LatencyMs: number | null;
}

export interface AttentionCard {
  id: string;
  service: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  whatChanged: string;
  supportingMetrics: Array<{ label: string; value: string }>;
  observedSymptoms: string[];
  possibleExplanations: string[];
  suggestedInvestigation: string;
}

export interface OperationalInsights {
  attentionCards: AttentionCard[];
  highestCostService: {
    service: string;
    totalCostUsd: number;
    sharePct: number;
  } | null;
}
