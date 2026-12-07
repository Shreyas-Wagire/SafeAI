import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { cleanUsageRecords, loadAndCleanDataset } from '../src/services/dataCleaner.js';
import { computeKpiSummary, computeServiceStats, filterRecords } from '../src/services/analytics.js';
import { createApp } from '../src/app.js';
import type { RawUsageRecord } from '../src/types/usage.js';

describe('Data Normalization & Deduplication', () => {
  it('normalizes service names, removes duplicates, sorts chronologically, and preserves quality flags', () => {
    const raw: RawUsageRecord[] = [
      {
        date: '2026-10-03',
        service: 'Search',
        region: 'ap-southeast-1',
        requests: 2000,
        errors: 40,
        p95_ms: 300,
        cost_usd: 50.0,
      },
      {
        date: '2026-10-01',
        service: 'Payments-API',
        region: 'ap-south-1',
        requests: 1000,
        errors: 10,
        p95_ms: null,
        cost_usd: 25.5,
      },
      {
        date: '2026-10-01',
        service: 'payments-api',
        region: 'ap-south-1',
        requests: 9999,
        errors: 99,
        p95_ms: 150,
        cost_usd: 99.9,
      },
      {
        date: '2026-10-02',
        service: 'auth-api',
        region: 'ap-south-1',
        requests: 500,
        errors: 5,
        p95_ms: 100,
        cost_usd: -12.34,
      },
    ];

    const result = cleanUsageRecords(raw);

    expect(result.qualitySummary.originalRecordCount).toBe(4);
    expect(result.qualitySummary.validRecordCount).toBe(3);
    expect(result.qualitySummary.duplicateRecordsRemoved).toBe(1);
    expect(result.qualitySummary.missingMeasurements).toBe(1);
    expect(result.qualitySummary.invalidValuesFlagged).toBe(1);
    expect(result.qualitySummary.normalizedServiceNames).toBe(2);
    expect(result.qualitySummary.unsortedRecordsFixed).toBe(1);

    // Chronological order
    expect(result.records.map((r) => r.date)).toEqual([
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
    ]);

    // First occurrence kept for duplicate key 2026-10-01|payments-api
    expect(result.records[0].service).toBe('payments-api');
    expect(result.records[0].requests).toBe(1000);
    expect(result.records[0].p95_ms).toBeNull();
    expect(result.records[0].flags.nullLatency).toBe(true);

    // Negative cost flagged and excluded from cost_usd
    expect(result.records[1].cost_usd).toBeNull();
    expect(result.records[1].rawCostUsd).toBe(-12.34);
    expect(result.records[1].flags.negativeCostFlagged).toBe(true);
  });
});

describe('KPI Calculations (Null Latency & Negative Cost Handling)', () => {
  it('excludes null p95_ms from average latency and excludes negative cost_usd from total cost', () => {
    const raw: RawUsageRecord[] = [
      {
        date: '2026-10-01',
        service: 'auth-api',
        region: 'ap-south-1',
        requests: 1000,
        errors: 10,
        p95_ms: 100,
        cost_usd: 20.0,
      },
      {
        date: '2026-10-02',
        service: 'auth-api',
        region: 'ap-south-1',
        requests: 2000,
        errors: 20,
        p95_ms: null, // Should NOT be treated as 0
        cost_usd: -50.0, // Should be excluded from total cost
      },
      {
        date: '2026-10-03',
        service: 'auth-api',
        region: 'ap-south-1',
        requests: 1000,
        errors: 10,
        p95_ms: 200,
        cost_usd: 30.0,
      },
    ];

    const { records } = cleanUsageRecords(raw);
    const kpis = computeKpiSummary(records, records, {});

    expect(kpis.totalRequests).toBe(4000);
    expect(kpis.totalErrors).toBe(40);
    expect(kpis.overallErrorRate).toBe(1.0); // 40 / 4000 * 100
    expect(kpis.totalInfrastructureCost).toBe(50.0); // 20 + 30 (excludes -50)
    expect(kpis.excludedNegativeCostCount).toBe(1);
    expect(kpis.averageP95LatencyMs).toBe(150); // (100 + 200) / 2, NOT (100 + 0 + 200) / 3
    expect(kpis.missingLatencyCount).toBe(1);
  });
});

describe('Real Dataset & Express API Integration', () => {
  const dataset = loadAndCleanDataset();
  const app = createApp(() => dataset);

  it('cleans the attached service-usage.json and detects expected data quality issues', () => {
    expect(dataset.qualitySummary.originalRecordCount).toBe(241);
    expect(dataset.qualitySummary.duplicateRecordsRemoved).toBe(2);
    expect(dataset.qualitySummary.validRecordCount).toBe(239);
    expect(dataset.qualitySummary.missingMeasurements).toBe(2);
    expect(dataset.qualitySummary.invalidValuesFlagged).toBe(1);

    const services = computeServiceStats(dataset.records);
    expect(services).toHaveLength(8);
    const searchSvc = services.find((s) => s.service === 'search');
    expect(searchSvc?.healthStatus).toBe('Critical');
  });

  it('serves /api/health, /api/usage, /api/usage/summary, /api/usage/services and validates dates', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('ok');

    const summaryRes = await request(app).get('/api/usage/summary?service=search');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.kpis.recordCount).toBe(30);
    expect(summaryRes.body.insights.attentionCards.length).toBeGreaterThan(0);

    const servicesRes = await request(app).get('/api/usage/services');
    expect(servicesRes.status).toBe(200);
    expect(servicesRes.body.count).toBe(8);

    const filtered = filterRecords(dataset.records, {
      startDate: '2026-10-01',
      endDate: '2026-10-05',
    });
    const usageRes = await request(app).get('/api/usage?startDate=2026-10-01&endDate=2026-10-05');
    expect(usageRes.status).toBe(200);
    expect(usageRes.body.count).toBe(filtered.length);

    const badRes = await request(app).get('/api/usage?startDate=invalid-date');
    expect(badRes.status).toBe(400);
    expect(badRes.body.error).toBeDefined();
  });
});
