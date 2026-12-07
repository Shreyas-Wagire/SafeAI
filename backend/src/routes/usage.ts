import { Router, type Request, type Response } from 'express';
import {
  computeDailyTrends,
  computeKpiSummary,
  computeOperationalInsights,
  computeServiceStats,
  filterRecords,
} from '../services/analytics.js';
import type { CleaningResult } from '../services/dataCleaner.js';
import type { UsageQueryFilters } from '../types/usage.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseFilters(req: Request): { filters?: UsageQueryFilters; error?: string } {
  const service = typeof req.query.service === 'string' ? req.query.service.trim() : undefined;
  const startDate =
    typeof req.query.startDate === 'string' ? req.query.startDate.trim() : undefined;
  const endDate = typeof req.query.endDate === 'string' ? req.query.endDate.trim() : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

  if (startDate && !DATE_REGEX.test(startDate)) {
    return { error: 'Invalid startDate format. Expected YYYY-MM-DD.' };
  }
  if (endDate && !DATE_REGEX.test(endDate)) {
    return { error: 'Invalid endDate format. Expected YYYY-MM-DD.' };
  }
  if (startDate && endDate && startDate > endDate) {
    return { error: 'startDate cannot be later than endDate.' };
  }

  return {
    filters: {
      service: service || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      search: search || undefined,
    },
  };
}

export function createUsageRouter(getDataset: () => CleaningResult): Router {
  const router = Router();

  router.get('/usage', (req: Request, res: Response) => {
    const { filters, error } = parseFilters(req);
    if (error || !filters) {
      res.status(400).json({ error });
      return;
    }

    const { records, qualitySummary } = getDataset();
    const filtered = filterRecords(records, filters);

    res.status(200).json({
      records: filtered,
      count: filtered.length,
      filters,
      dataQuality: qualitySummary,
    });
  });

  router.get('/usage/summary', (req: Request, res: Response) => {
    const { filters, error } = parseFilters(req);
    if (error || !filters) {
      res.status(400).json({ error });
      return;
    }

    const { records, qualitySummary } = getDataset();
    const filtered = filterRecords(records, filters);
    const kpis = computeKpiSummary(filtered, records, filters);
    const dailyTrends = computeDailyTrends(filtered);
    const insights = computeOperationalInsights(filtered);
    const availableServices = Array.from(new Set(records.map((r) => r.service))).sort();
    const fullDateRange = {
      min: records[0]?.date ?? null,
      max: records[records.length - 1]?.date ?? null,
    };

    res.status(200).json({
      kpis,
      dailyTrends,
      insights,
      dataQuality: qualitySummary,
      meta: {
        availableServices,
        fullDateRange,
        lastRefreshedAt: new Date().toISOString(),
      },
    });
  });

  router.get('/usage/services', (req: Request, res: Response) => {
    const { filters, error } = parseFilters(req);
    if (error || !filters) {
      res.status(400).json({ error });
      return;
    }

    const { records } = getDataset();
    const filtered = filterRecords(records, filters);
    const services = computeServiceStats(filtered);

    res.status(200).json({
      services,
      count: services.length,
      filters,
    });
  });

  return router;
}
