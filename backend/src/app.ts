import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { createUsageRouter } from './routes/usage.js';
import { loadAndCleanDataset, type CleaningResult } from './services/dataCleaner.js';

export function createApp(customDatasetLoader?: () => CleaningResult) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const getDataset = customDatasetLoader ?? (() => loadAndCleanDataset());

  app.get('/api/health', (_req: Request, res: Response) => {
    try {
      const dataset = getDataset();
      res.status(200).json({
        status: 'ok',
        service: 'opsmonitor-api',
        timestamp: new Date().toISOString(),
        recordsLoaded: dataset.records.length,
      });
    } catch (err) {
      res.status(500).json({
        status: 'error',
        message: err instanceof Error ? err.message : 'Failed to load dataset',
      });
    }
  });

  app.use('/api', createUsageRouter(getDataset));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  });

  return app;
}
