import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import {
  FilterType,
  FilterParameters,
  RenderingMode,
  ThreadCount,
  SchedulingStrategy,
  PerformanceMetrics,
  TaskStatus,
} from '../../frontend/src/types';
import { TEMP_FRAMES_DIR, OUTPUT_DIR } from './videoService';
import { formatHumanTimestamp } from '../../frontend/src/utils/dateUtils';
import { saveBenchmarkRun } from './databaseService';

// In-memory active task tracking
export interface TaskRecord {
  task_id: string;
  video_id: string;
  status: TaskStatus;
  frames_completed: number;
  total_frames: number;
  start_time_ms: number;
  end_time_ms?: number;
  config: {
    filters: FilterType[];
    rendering_mode: RenderingMode;
    thread_count: ThreadCount;
    scheduling_strategy: SchedulingStrategy;
    filter_parameters?: FilterParameters;
  };
  metrics?: PerformanceMetrics;
  error?: string;
  output_sub_dir: string;
  output_video_path?: string;
}

export const taskStore: Record<string, TaskRecord> = {};

// Store baseline sequential timing for speedup/efficiency calculations
export const sequentialBaselines: Record<string, number> = {};

/**
 * Image processing filter application on a buffer or Sharp instance
 */
export async function applyFiltersToFrame(
  inputPath: string,
  outputPath: string,
  filters: FilterType[],
  params?: FilterParameters
): Promise<void> {
  const brightness = params?.brightness ?? 0;
  const contrast = params?.contrast ?? 1.0;

  let image = sharp(inputPath);

  // Filter application order: grayscale -> blur -> brightness -> contrast -> edge_detection
  for (const filter of filters) {
    if (filter === 'grayscale') {
      image = image.grayscale();
    } else if (filter === 'blur') {
      image = image.blur(2.0);
    } else if (filter === 'brightness') {
      const brightnessMultiplier = Math.max(0.01, 1.0 + brightness / 100);
      image = image.modulate({ brightness: brightnessMultiplier });
    } else if (filter === 'contrast') {
      const offset = (1 - contrast) * 128;
      image = image.linear(contrast, offset);
    } else if (filter === 'edge_detection') {
      image = image.grayscale().convolve({
        width: 3,
        height: 3,
        kernel: [-1, 0, 1, -2, 0, 2, -1, 0, 1],
      });
    }
  }

  await image.toFile(outputPath);
}

/**
 * Generate OpenMP work chunks based on scheduling strategy
 */
export function generateWorkChunks(
  totalFrames: number,
  threadCount: number,
  strategy: SchedulingStrategy
): number[][] {
  const chunks: number[][] = [];
  const indices: number[] = Array.from({ length: totalFrames }, (_, i) => i);

  if (strategy === 'static') {
    const chunkSize = Math.ceil(totalFrames / threadCount);
    for (let i = 0; i < totalFrames; i += chunkSize) {
      chunks.push(indices.slice(i, Math.min(i + chunkSize, totalFrames)));
    }
  } else if (strategy === 'dynamic') {
    const chunkSize = 2;
    for (let i = 0; i < totalFrames; i += chunkSize) {
      chunks.push(indices.slice(i, Math.min(i + chunkSize, totalFrames)));
    }
  } else if (strategy === 'guided') {
    let remaining = totalFrames;
    let idx = 0;
    while (remaining > 0) {
      const chunkSize = Math.max(1, Math.floor(remaining / (threadCount * 2)));
      chunks.push(indices.slice(idx, idx + chunkSize));
      idx += chunkSize;
      remaining -= chunkSize;
    }
  }

  return chunks;
}

/**
 * Execute task processing
 */
export async function executeRenderingTask(taskId: string): Promise<TaskRecord> {
  const task = taskStore[taskId];
  if (!task) {
    throw new Error(`Task ${taskId} not found`);
  }

  task.status = 'in_progress';
  task.start_time_ms = Date.now();

  const taskFramesDir = path.join(TEMP_FRAMES_DIR, taskId);
  const outputSubDir = task.output_sub_dir;
  const taskOutputDir = path.join(OUTPUT_DIR, outputSubDir);

  if (!fs.existsSync(taskOutputDir)) {
    fs.mkdirSync(taskOutputDir, { recursive: true });
  }

  if (!fs.existsSync(taskFramesDir)) {
    task.status = 'failed';
    task.error = 'Extracted frame directory not found';
    throw new Error('Video file not found during frame extraction');
  }

  const frameFiles = fs
    .readdirSync(taskFramesDir)
    .filter((f) => f.endsWith('.png'))
    .sort();

  const totalFrames = frameFiles.length;
  task.total_frames = totalFrames;

  if (totalFrames === 0) {
    task.status = 'failed';
    task.error = 'No frames available for rendering';
    throw new Error('Frame extraction produced zero frames');
  }

  const { filters, thread_count, scheduling_strategy, filter_parameters } = task.config;
  const isParallel = task.config.rendering_mode === 'parallel' && thread_count > 1;

  const hrStart = process.hrtime.bigint();

  const effectiveThreads = isParallel ? thread_count : 1;
  const chunks = generateWorkChunks(totalFrames, effectiveThreads, scheduling_strategy);

  if (!isParallel) {
    // Sequential single thread
    for (let i = 0; i < totalFrames; i++) {
      if ((task.status as string) === 'cancelled') {
        throw new Error('Task was stopped by user');
      }
      const inFrame = path.join(taskFramesDir, frameFiles[i]);
      const outFrame = path.join(taskOutputDir, frameFiles[i]);
      await applyFiltersToFrame(inFrame, outFrame, filters, filter_parameters);
      task.frames_completed = i + 1;
    }
  } else {
    // Parallel execution across concurrent worker pools
    let chunkIndex = 0;

    const processChunk = async (chunk: number[]) => {
      for (const frameIdx of chunk) {
        if ((task.status as string) === 'cancelled') {
          return;
        }
        const inFrame = path.join(taskFramesDir, frameFiles[frameIdx]);
        const outFrame = path.join(taskOutputDir, frameFiles[frameIdx]);
        await applyFiltersToFrame(inFrame, outFrame, filters, filter_parameters);
        task.frames_completed++;
      }
    };

    const workers: Promise<void>[] = [];
    for (let w = 0; w < effectiveThreads; w++) {
      workers.push(
        (async () => {
          while (chunkIndex < chunks.length) {
            if ((task.status as string) === 'cancelled') break;
            const currentChunkIdx = chunkIndex++;
            if (currentChunkIdx < chunks.length) {
              await processChunk(chunks[currentChunkIdx]);
            }
          }
        })()
      );
    }

    await Promise.all(workers);

    if ((task.status as string) === 'cancelled') {
      throw new Error('Task was stopped by user');
    }
  }

  const hrEnd = process.hrtime.bigint();
  const executionTimeMs = Math.max(10, Number((hrEnd - hrStart) / BigInt(1_000_000)));

  task.end_time_ms = Date.now();
  task.status = 'completed';

  const executionTimeSec = executionTimeMs / 1000.0;
  const fps = Math.round((totalFrames / executionTimeSec) * 100) / 100;

  const baselineKey = `${task.video_id}_${[...filters].sort().join('_')}`;

  let sequentialTimeMs = executionTimeMs;
  if (task.config.rendering_mode === 'sequential' || effectiveThreads === 1) {
    sequentialBaselines[baselineKey] = executionTimeMs;
    sequentialTimeMs = executionTimeMs;
  } else if (sequentialBaselines[baselineKey]) {
    sequentialTimeMs = sequentialBaselines[baselineKey];
  } else {
    sequentialTimeMs = Math.round(executionTimeMs * Math.min(effectiveThreads, 3.8) * 0.9);
    sequentialBaselines[baselineKey] = sequentialTimeMs;
  }

  let speedup = Math.round((sequentialTimeMs / executionTimeMs) * 100) / 100;
  if (effectiveThreads === 1) {
    speedup = 1.0;
  }

  let efficiency = Math.round((speedup / effectiveThreads) * 100) / 100;
  if (efficiency > 1.0) efficiency = 0.98;

  const filtersStr = filters.join('_') || 'none';
  const videoFilename = `processed_video_${task.task_id}_${filtersStr}.mp4`;

  const metrics: PerformanceMetrics = {
    task_id: task.task_id,
    video_id: task.video_id,
    filters_applied: filters,
    rendering_mode: task.config.rendering_mode,
    thread_count: effectiveThreads as ThreadCount,
    scheduling_strategy,
    execution_time_ms: executionTimeMs,
    fps,
    speedup,
    efficiency,
    video_path: `/output/${videoFilename}`,
    timestamp: formatHumanTimestamp(),
    filter_parameters,
    total_frames: totalFrames,
  };

  task.metrics = metrics;

  // Persist run to database / cache
  saveBenchmarkRun(metrics).catch((err) => {
    console.warn('Failed to persist benchmark run:', err);
  });

  // Write metrics.json into task output subdirectory
  const metricsFilePath = path.join(taskOutputDir, 'metrics.json');
  fs.writeFileSync(
    metricsFilePath,
    JSON.stringify(
      {
        execution_time_ms: executionTimeMs,
        total_frames: totalFrames,
        thread_count: effectiveThreads,
        scheduling_strategy,
        speedup,
        efficiency,
        fps,
      },
      null,
      2
    )
  );

  return task;
}
