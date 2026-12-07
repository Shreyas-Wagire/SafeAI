import fs from 'node:fs';
import path from 'node:path';
import type {
  CleanedUsageRecord,
  DataQualityIssue,
  DataQualitySummary,
  RawUsageRecord,
} from '../types/usage.js';

export interface CleaningResult {
  records: CleanedUsageRecord[];
  qualitySummary: DataQualitySummary;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

export function cleanUsageRecords(rawRecords: RawUsageRecord[]): CleaningResult {
  const issues: DataQualityIssue[] = [];
  const seenKeys = new Set<string>();
  const cleaned: CleanedUsageRecord[] = [];

  let duplicateRecordsRemoved = 0;
  let invalidValuesFlagged = 0;
  let missingMeasurements = 0;
  let normalizedServiceNames = 0;
  let unsortedRecordsFixed = 0;
  let prevDate = '';

  for (let i = 0; i < rawRecords.length; i++) {
    const raw = rawRecords[i];
    if (!raw || typeof raw !== 'object') {
      invalidValuesFlagged++;
      issues.push({
        type: 'invalid_record',
        detail: `Row ${i + 1}: Non-object record skipped.`,
      });
      continue;
    }

    const rawDate = typeof raw.date === 'string' ? raw.date.trim() : '';
    const rawService = typeof raw.service === 'string' ? raw.service.trim() : '';
    const rawRegion = typeof raw.region === 'string' ? raw.region.trim() : 'unknown';

    if (!DATE_REGEX.test(rawDate) || !rawService) {
      invalidValuesFlagged++;
      issues.push({
        type: 'invalid_record',
        date: rawDate || undefined,
        service: rawService || undefined,
        detail: `Row ${i + 1}: Missing or invalid date/service.`,
      });
      continue;
    }

    const normalizedService = rawService.toLowerCase();
    const wasNormalized = normalizedService !== rawService;
    if (wasNormalized) {
      normalizedServiceNames++;
      issues.push({
        type: 'service_name_normalized',
        date: rawDate,
        service: normalizedService,
        detail: `Normalized service name "${rawService}" to "${normalizedService}" on ${rawDate}.`,
      });
    }

    if (prevDate && rawDate < prevDate) {
      unsortedRecordsFixed++;
      issues.push({
        type: 'unsorted_date',
        date: rawDate,
        service: normalizedService,
        detail: `Out-of-order record (${rawDate} after ${prevDate}) for ${normalizedService}; sorted chronologically.`,
      });
    }
    prevDate = rawDate;

    const dedupKey = `${rawDate}|${normalizedService}`;
    if (seenKeys.has(dedupKey)) {
      duplicateRecordsRemoved++;
      issues.push({
        type: 'duplicate_removed',
        date: rawDate,
        service: normalizedService,
        detail: `Duplicate record removed for ${normalizedService} on ${rawDate} (key: ${dedupKey}).`,
      });
      continue;
    }
    seenKeys.add(dedupKey);

    const requests = isValidFiniteNumber(raw.requests) && raw.requests >= 0 ? raw.requests : 0;
    if (!isValidFiniteNumber(raw.requests) || raw.requests < 0) {
      invalidValuesFlagged++;
      issues.push({
        type: 'invalid_record',
        date: rawDate,
        service: normalizedService,
        detail: `Invalid requests value (${String(raw.requests)}) for ${normalizedService} on ${rawDate}; defaulted to 0.`,
      });
    }

    const errors = isValidFiniteNumber(raw.errors) && raw.errors >= 0 ? raw.errors : 0;
    if (!isValidFiniteNumber(raw.errors) || raw.errors < 0) {
      invalidValuesFlagged++;
      issues.push({
        type: 'invalid_record',
        date: rawDate,
        service: normalizedService,
        detail: `Invalid errors value (${String(raw.errors)}) for ${normalizedService} on ${rawDate}; defaulted to 0.`,
      });
    }

    let p95Ms: number | null = null;
    let nullLatency = false;
    if (raw.p95_ms === null || raw.p95_ms === undefined) {
      nullLatency = true;
      missingMeasurements++;
      issues.push({
        type: 'null_latency',
        date: rawDate,
        service: normalizedService,
        detail: `Missing p95_ms (null) for ${normalizedService} on ${rawDate}; preserved as null (excluded from latency average).`,
      });
    } else if (isValidFiniteNumber(raw.p95_ms) && raw.p95_ms >= 0) {
      p95Ms = raw.p95_ms;
    } else {
      nullLatency = true;
      invalidValuesFlagged++;
      issues.push({
        type: 'invalid_record',
        date: rawDate,
        service: normalizedService,
        detail: `Invalid p95_ms value (${String(raw.p95_ms)}) for ${normalizedService} on ${rawDate}; treated as null.`,
      });
    }

    let costUsd: number | null = null;
    let rawCostUsd: number | null = null;
    let negativeCostFlagged = false;
    if (isValidFiniteNumber(raw.cost_usd)) {
      rawCostUsd = raw.cost_usd;
      if (raw.cost_usd < 0) {
        negativeCostFlagged = true;
        invalidValuesFlagged++;
        issues.push({
          type: 'negative_cost',
          date: rawDate,
          service: normalizedService,
          detail: `Negative cost_usd (${raw.cost_usd}) flagged for ${normalizedService} on ${rawDate}; excluded from financial totals.`,
        });
      } else {
        costUsd = raw.cost_usd;
      }
    } else {
      invalidValuesFlagged++;
      issues.push({
        type: 'invalid_record',
        date: rawDate,
        service: normalizedService,
        detail: `Invalid cost_usd (${String(raw.cost_usd)}) for ${normalizedService} on ${rawDate}; excluded from financial totals.`,
      });
    }

    cleaned.push({
      date: rawDate,
      service: normalizedService,
      region: rawRegion,
      requests,
      errors,
      p95_ms: p95Ms,
      cost_usd: costUsd,
      rawCostUsd,
      flags: {
        negativeCostFlagged,
        nullLatency,
        normalizedServiceName: wasNormalized,
      },
    });
  }

  cleaned.sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    return dateCmp !== 0 ? dateCmp : a.service.localeCompare(b.service);
  });

  return {
    records: cleaned,
    qualitySummary: {
      originalRecordCount: rawRecords.length,
      validRecordCount: cleaned.length,
      duplicateRecordsRemoved,
      invalidValuesFlagged,
      missingMeasurements,
      normalizedServiceNames,
      unsortedRecordsFixed,
      issues,
    },
  };
}

export function loadAndCleanDataset(datasetPath?: string): CleaningResult {
  const resolvedPath =
    datasetPath ?? path.resolve(process.cwd(), '..', 'service-usage.json');
  const fallbackPath = path.resolve(process.cwd(), 'service-usage.json');
  const targetPath = fs.existsSync(resolvedPath) ? resolvedPath : fallbackPath;

  const rawText = fs.readFileSync(targetPath, 'utf-8');
  const parsed = JSON.parse(rawText) as RawUsageRecord[];
  if (!Array.isArray(parsed)) {
    throw new Error('Dataset root must be a JSON array.');
  }
  return cleanUsageRecords(parsed);
}
