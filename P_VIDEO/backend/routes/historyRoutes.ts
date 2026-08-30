import { Router, Request, Response } from 'express';
import { taskStore } from '../services/renderingEngine';
import { getBenchmarkHistory } from '../services/databaseService';
import { PerformanceMetrics } from '../../frontend/src/types';

const router = Router();

// API 9: Get Benchmark History (combines database persistent runs + active session memory runs)
router.get('/history', async (req: Request, res: Response) => {
  try {
    const memoryHistory = Object.values(taskStore)
      .filter((t) => t.status === 'completed' && t.metrics)
      .map((t) => t.metrics!);

    const dbHistory = await getBenchmarkHistory(100);

    // Combine by task_id
    const map = new Map<string, PerformanceMetrics>();
    for (const item of dbHistory) {
      if (item && item.task_id) map.set(item.task_id, item);
    }
    for (const item of memoryHistory) {
      if (item && item.task_id) map.set(item.task_id, item);
    }

    const merged = Array.from(map.values());

    return res.status(200).json({
      status: 'success',
      count: merged.length,
      history: merged,
    });
  } catch (err: any) {
    return res.status(500).json({
      status: 'error',
      error: err.message || 'Failed to fetch benchmark history',
    });
  }
});

export default router;
