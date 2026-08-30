/**
 * Parallel Video Rendering System - Types & Interfaces
 */

export type FilterType = 'grayscale' | 'blur' | 'brightness' | 'contrast' | 'edge_detection';

export type RenderingMode = 'sequential' | 'parallel';

export type ThreadCount = 1 | 2 | 4 | 8;

export type SchedulingStrategy = 'static' | 'dynamic' | 'guided';

export interface FilterParameters {
  brightness: number; // -100 to +100
  contrast: number; // 0.5 to 3.0
}

export interface VideoMetadata {
  video_id: string;
  filename: string;
  duration_seconds: number;
  width: number;
  height: number;
  frame_rate: number;
  total_frames: number;
  file_size_bytes?: number;
  url?: string;
  is_sample?: boolean;
}

export interface RenderingConfig {
  video_id: string;
  filters: FilterType[];
  rendering_mode: RenderingMode;
  thread_count: ThreadCount;
  scheduling_strategy: SchedulingStrategy;
  filter_parameters?: FilterParameters;
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';

export interface ProgressData {
  task_id: string;
  status: TaskStatus;
  frames_completed: number;
  total_frames: number;
  progress_percentage: number;
  elapsed_seconds: number;
  active_threads?: number;
  current_fps?: number;
  error?: string;
}

export interface PerformanceMetrics {
  task_id: string;
  video_id: string;
  filters_applied: FilterType[];
  rendering_mode: RenderingMode;
  thread_count: ThreadCount;
  scheduling_strategy: SchedulingStrategy;
  execution_time_ms: number;
  fps: number;
  speedup: number;
  efficiency: number;
  video_path: string;
  timestamp: string;
  filter_parameters?: FilterParameters;
  total_frames: number;
}

export interface CSVReportResponse {
  status: string;
  report_id: string;
  filename: string;
  download_url: string;
  rows_exported: number;
}

export interface SampleVideoOption {
  id: string;
  title: string;
  description: string;
  category: string;
  filename: string;
  duration: number;
  resolution: string;
  fps: number;
  total_frames: number;
  metadata?: VideoMetadata;
}

export interface MongoStatus {
  configured: boolean;
  connected: boolean;
  dbName?: string;
  error?: string;
}
