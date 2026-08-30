import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import {
  taskStore,
  executeRenderingTask,
  TaskRecord,
} from '../services/renderingEngine.js';
import {
  extractFrames,
  reconstructVideo,
  videoRegistry,
  REPORTS_DIR,
  OUTPUT_DIR,
} from '../services/videoService.js';
import { saveBenchmarkRun } from '../services/databaseService.js';
import {
  RenderingConfig,
  ThreadCount,
  SchedulingStrategy,
  FilterType,
  PerformanceMetrics,
  CSVReportResponse,
} from '../../src/types.js';
import { formatHumanTimestamp } from '../../src/utils/dateUtils.js';

const router = Router();

async function ensureRenderedVideoReady(videoPath: string): Promise<void> {
  const maxAttempts = 25;
  let lastSize = -1;
  let stableCount = 0;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const stat = await fs.promises.stat(videoPath);
      if (stat.size > 0) {
        if (stat.size === lastSize) {
          stableCount += 1;
        } else {
          lastSize = stat.size;
          stableCount = 0;
        }

        if (stableCount >= 2) {
          return;
        }
      }
    } catch (error) {
      // File not visible yet; retry shortly.
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error(`Processed MP4 was not fully written or is empty: ${videoPath}`);
}

// API 3: Start rendering task
router.post('/rendering/start', async (req: Request, res: Response) => {
  const body: RenderingConfig = req.body;
  const { video_id, filters, rendering_mode, thread_count, scheduling_strategy, filter_parameters } = body;

  if (!video_id || !videoRegistry[video_id]) {
    return res.status(404).json({
      status: 'error',
      error: 'Video file not found',
      status_code: 404,
    });
  }

  const validThreads: ThreadCount[] = [1, 2, 4, 8];
  if (rendering_mode === 'parallel' && !validThreads.includes(thread_count as ThreadCount)) {
    return res.status(400).json({
      status: 'error',
      error: 'Invalid configuration: thread_count must be 1, 2, 4, or 8',
      status_code: 400,
    });
  }

  const validStrategies: SchedulingStrategy[] = ['static', 'dynamic', 'guided'];
  if (!validStrategies.includes(scheduling_strategy)) {
    return res.status(400).json({
      status: 'error',
      error: 'Invalid configuration: scheduling_strategy must be static, dynamic, or guided',
      status_code: 400,
    });
  }

  if (!filters || !Array.isArray(filters) || filters.length === 0) {
    return res.status(400).json({
      status: 'error',
      error: 'At least one rendering filter must be selected',
      status_code: 400,
    });
  }

  const taskId = `task_${Date.now()}`;
  const videoMeta = videoRegistry[video_id];
  const outputSubDir = taskId;

  const taskRecord: TaskRecord = {
    task_id: taskId,
    video_id,
    status: 'pending',
    frames_completed: 0,
    total_frames: videoMeta.total_frames,
    start_time_ms: Date.now(),
    config: {
      filters: filters as FilterType[],
      rendering_mode: rendering_mode || 'parallel',
      thread_count: (rendering_mode === 'sequential' ? 1 : thread_count) as ThreadCount,
      scheduling_strategy: scheduling_strategy || 'static',
      filter_parameters,
    },
    output_sub_dir: outputSubDir,
  };

  taskStore[taskId] = taskRecord;

  (async () => {
    try {
      await extractFrames(video_id, taskId);
      await executeRenderingTask(taskId);

      const filtersStr = (filters || []).join('_') || 'none';
      const outputVideoName = `processed_video_${taskId}_${filtersStr}.mp4`;

      const reconstructedPath = await reconstructVideo(
        taskId,
        outputSubDir,
        videoMeta.frame_rate || 30,
        outputVideoName
      );

      const outputFilePath = path.join(OUTPUT_DIR, outputVideoName);
      await ensureRenderedVideoReady(outputFilePath);

      if (taskStore[taskId] && taskStore[taskId].metrics) {
        taskStore[taskId].metrics!.video_path = reconstructedPath;
        taskStore[taskId].output_video_path = reconstructedPath;

        saveBenchmarkRun(taskStore[taskId].metrics!).catch((mErr: unknown) => {
          const message = mErr instanceof Error ? mErr.message : String(mErr);
          console.error('Failed to persist benchmark to database:', message);
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Rendering engine encountered an error';
      console.error(`Rendering task ${taskId} failed:`, message);
      if (taskStore[taskId]) {
        taskStore[taskId].status = 'failed';
        taskStore[taskId].error = message;
      }
    }
  })();

  return res.status(202).json({
    status: 'accepted',
    task_id: taskId,
    message: 'Rendering started successfully',
  });
});

// API 4: Get rendering progress
router.get('/rendering/:taskId/progress', (req: Request, res: Response) => {
  const taskId = req.params.taskId;
  const task = taskStore[taskId];

  if (!task) {
    return res.status(404).json({
      status: 'error',
      error: 'Task not found',
      status_code: 404,
    });
  }

  const elapsedSeconds = Math.round((Date.now() - task.start_time_ms) / 100) / 10;
  const totalFrames = task.total_frames || 1;
  const progressPercentage = Math.min(
    100,
    Math.round((task.frames_completed / totalFrames) * 1000) / 10
  );

  if (task.status === 'failed') {
    return res.status(500).json({
      status: 'failed',
      task_id: taskId,
      error: task.error || 'Rendering engine encountered an error',
      status_code: 500,
    });
  }

  return res.status(200).json({
    status: task.status === 'completed' ? 'completed' : task.status === 'cancelled' ? 'cancelled' : 'in_progress',
    task_id: taskId,
    frames_completed: task.frames_completed,
    total_frames: totalFrames,
    progress_percentage: progressPercentage,
    elapsed_seconds: elapsedSeconds,
  });
});

// API 4.5: Cancel rendering task
router.post('/rendering/:taskId/cancel', (req: Request, res: Response) => {
  const taskId = req.params.taskId;
  const task = taskStore[taskId];

  if (!task) {
    return res.status(404).json({
      status: 'error',
      error: 'Task not found',
      status_code: 404,
    });
  }

  if (task.status === 'in_progress' || task.status === 'pending') {
    task.status = 'cancelled';
    task.error = 'Task was stopped by user';
    return res.status(200).json({
      status: 'success',
      message: 'Rendering task cancelled successfully',
      task_id: taskId,
    });
  }

  return res.status(400).json({
    status: 'error',
    error: `Task cannot be cancelled because it is in '${task.status}' state`,
    status_code: 400,
  });
});

// API 5: Get rendering results
router.get('/results/:taskId', (req: Request, res: Response) => {
  const taskId = req.params.taskId;
  const task = taskStore[taskId];

  if (!task) {
    return res.status(404).json({
      status: 'error',
      error: 'Task not found',
      status_code: 404,
    });
  }

  if (task.status === 'failed') {
    return res.status(500).json({
      status: 'error',
      error: task.error || 'Rendering engine encountered an error',
      status_code: 500,
    });
  }

  if (task.status !== 'completed' || !task.metrics) {
    return res.status(202).json({
      status: 'in_progress',
      message: 'Task is still processing',
    });
  }

  const outputPath = task.metrics.video_path ? path.join(process.cwd(), task.metrics.video_path.replace(/^\/+/, '')) : null;
  if (!outputPath || !fs.existsSync(outputPath) || fs.statSync(outputPath).size <= 0) {
    task.status = 'failed';
    task.error = 'Processed MP4 output was not ready or is empty; rendering result is not valid for browser playback.';
    return res.status(500).json({
      status: 'error',
      error: task.error,
      task_id: taskId,
      status_code: 500,
    });
  }

  const m = task.metrics;

  return res.status(200).json({
    status: 'success',
    task_id: m.task_id,
    filters_applied: m.filters_applied,
    rendering_mode: m.rendering_mode,
    thread_count: m.thread_count,
    scheduling_strategy: m.scheduling_strategy,
    execution_time_ms: m.execution_time_ms,
    fps: m.fps,
    speedup: m.speedup,
    efficiency: m.efficiency,
    video_path: m.video_path,
    timestamp: m.timestamp,
    total_frames: m.total_frames,
  });
});

// API 6: Generate CSV performance report
router.post('/reports/generate', (req: Request, res: Response) => {
  try {
    const taskId = req.body?.task_id;
    const timestamp = Date.now();
    const filename = `performance_report_${timestamp}.csv`;
    const filePath = path.join(REPORTS_DIR, filename);

    let metricsList: PerformanceMetrics[] = [];

    if (taskId && taskStore[taskId] && taskStore[taskId].metrics) {
      metricsList = [taskStore[taskId].metrics!];
    } else {
      metricsList = (Object.values(taskStore) as TaskRecord[])
        .filter((t): t is TaskRecord => t.status === 'completed' && Boolean(t.metrics))
        .map((t) => t.metrics!);
    }

    const headers = [
      'rendering_id',
      'filters_applied',
      'thread_count',
      'scheduling_strategy',
      'execution_time_ms',
      'speedup',
      'efficiency',
      'fps',
      'timestamp',
    ];

    const rows = metricsList.map((m) => {
      const filtersApplied = (m.filters_applied || []).join(';') || 'none';
      return [
        m.task_id,
        `"${filtersApplied}"`,
        m.thread_count,
        m.scheduling_strategy,
        m.execution_time_ms,
        m.speedup,
        m.efficiency,
        m.fps,
        `"${formatHumanTimestamp(m.timestamp)}"`,
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    fs.writeFileSync(filePath, csvContent, 'utf-8');

    const reportData: CSVReportResponse = {
      status: 'success',
      report_id: `report_${timestamp}`,
      filename,
      download_url: `/api/reports/download/${filename}`,
      rows_exported: metricsList.length,
    };

    return res.status(200).json(reportData);
  } catch (err: any) {
    return res.status(500).json({
      status: 'error',
      error: err.message || 'Failed to generate report',
      status_code: 500,
    });
  }
});

// API 7: Download CSV performance report
router.get('/reports/download/:filename', (req: Request, res: Response) => {
  const filename = req.params.filename;
  const filePath = path.join(REPORTS_DIR, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      status: 'error',
      error: 'Report file not found',
      status_code: 404,
    });
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.sendFile(filePath);
});

export default router;
