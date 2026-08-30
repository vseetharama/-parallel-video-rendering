import { Router, Request, Response } from 'express';
import { getDbStatus } from '../services/databaseService';

const router = Router();

// API 8: Get MongoDB Atlas connection status
router.get('/db/status', async (req: Request, res: Response) => {
  try {
    const mongoStatus = getDbStatus();
    return res.status(200).json({
      status: 'success',
      mongodb: mongoStatus,
    });
  } catch (err: any) {
    return res.status(500).json({
      status: 'error',
      error: err.message || 'Failed to fetch DB status',
    });
  }
});

export default router;
