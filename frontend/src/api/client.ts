import type {
  DashboardFilters,
  UsageServicesResponse,
  UsageSummaryResponse,
} from '../types/dashboard';

function buildQueryString(filters: DashboardFilters): string {
  const params = new URLSearchParams();
  if (filters.service && filters.service !== 'all') {
    params.set('service', filters.service);
  }
  if (filters.startDate) {
    params.set('startDate', filters.startDate);
  }
  if (filters.endDate) {
    params.set('endDate', filters.endDate);
  }
  if (filters.search.trim()) {
    params.set('search', filters.search.trim());
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) errorMessage = body.error;
    } catch {
      // Ignore JSON parse error on non-JSON error responses
    }
    throw new Error(errorMessage);
  }
  return (await response.json()) as T;
}

export async function fetchDashboardData(
  filters: DashboardFilters,
  signal?: AbortSignal
): Promise<{ summary: UsageSummaryResponse; services: UsageServicesResponse }> {
  const qs = buildQueryString(filters);
  const [summary, services] = await Promise.all([
    fetchJson<UsageSummaryResponse>(`/api/usage/summary${qs}`, signal),
    fetchJson<UsageServicesResponse>(`/api/usage/services${qs}`, signal),
  ]);
  return { summary, services };
}
