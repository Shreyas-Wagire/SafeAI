export type HealthStatus = 'Healthy' | 'Warning' | 'Critical';

export interface DataQualityIssue {
  type:
    | 'duplicate_removed'
    | 'negative_cost'
    | 'null_latency'
    | 'service_name_normalized'
    | 'unsorted_date'
    | 'invalid_record';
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

export interface UsageSummaryResponse {
  kpis: KpiSummary;
  dailyTrends: DailyTrendPoint[];
  insights: OperationalInsights;
  dataQuality: DataQualitySummary;
  meta: {
    availableServices: string[];
    fullDateRange: {
      min: string | null;
      max: string | null;
    };
    lastRefreshedAt: string;
  };
}

export interface UsageServicesResponse {
  services: ServiceStats[];
  count: number;
}

export interface DashboardFilters {
  service: string;
  startDate: string;
  endDate: string;
  search: string;
}
