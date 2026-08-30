import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';
import { VideoMetadata, SampleVideoOption } from '../../frontend/src/types';

const execAsync = promisify(exec);

// Full path to FFmpeg executables
const FFMPEG_PATH = 'D:\\Program Files\\ffmpeg-9.0.1-essentials_build\\bin\\ffmpeg.exe';
const FFPROBE_PATH = 'D:\\Program Files\\ffmpeg-9.0.1-essentials_build\\bin\\ffprobe.exe';

export const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
export const TEMP_FRAMES_DIR = path.join(process.cwd(), 'temp_frames');
export const OUTPUT_DIR = path.join(process.cwd(), 'output');
export const REPORTS_DIR = path.join(process.cwd(), 'reports');

// Ensure required directories exist
export function ensureDirectoriesExist() {
  [UPLOADS_DIR, TEMP_FRAMES_DIR, OUTPUT_DIR, REPORTS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

// In-memory registry of uploaded & sample videos
export const videoRegistry: Record<string, VideoMetadata> = {};

export const SAMPLE_VIDEOS: SampleVideoOption[] = [
  {
    id: 'sample_traffic',
    title: 'Traffic & Motion Simulation',
    description: 'High-density urban traffic pattern with varying light & object movement.',
    category: 'Transportation',
    filename: 'sample_traffic.mp4',
    duration: 3,
    resolution: '640x360',
    fps: 24,
    total_frames: 72,
  },
  {
    id: 'sample_fluid',
    title: 'Particle Fluid Dynamics',
    description: 'Complex particle swirl dynamics testing image contrast & blur algorithms.',
    category: 'Physics Simulation',
    filename: 'sample_fluid.mp4',
    duration: 5,
    resolution: '854x480',
    fps: 30,
    total_frames: 150,
  },
  {
    id: 'sample_geometry',
    title: '3D Geometric Fractals',
    description: 'High frequency edge-dense geometric motion ideal for Canny/Sobel filters.',
    category: 'Computer Graphics',
    filename: 'sample_geometry.mp4',
    duration: 4,
    resolution: '1280x720',
    fps: 30,
    total_frames: 120,
  },
  {
    id: 'sample_cinema_1080p',
    title: 'Full HD 1080p Benchmark',
    description: 'High-resolution 1080p benchmark sample with 300 frames for multi-thread stress testing.',
    category: 'High-Res Benchmark',
    filename: 'sample_cinema_1080p.mp4',
    duration: 10,
    resolution: '1920x1080',
    fps: 30,
    total_frames: 300,
  },
  {
    id: 'sample_ultra_1440p',
    title: '1440p Ultra HD Stress Sample',
    description: '2K/1440p high-density video sample with 300 frames for OpenMP scaling benchmarks.',
    category: 'High-Res Benchmark',
    filename: 'sample_ultra_1440p.mp4',
    duration: 5,
    resolution: '2560x1440',
    fps: 60,
    total_frames: 300,
  },
];

// Generate sample videos on startup if they don't exist
export async function initSampleVideos() {
  ensureDirectoriesExist();

  for (const sample of SAMPLE_VIDEOS) {
    const videoPath = path.join(UPLOADS_DIR, sample.filename);
    let isVideoValid = false;
    if (fs.existsSync(videoPath)) {
      try {
        const stats = fs.statSync(videoPath);
        if (stats.size > 5000) {
          await execAsync(`ffprobe -v error "${videoPath}"`);
          isVideoValid = true;
        }
      } catch {
        isVideoValid = false;
      }
    }

    if (!isVideoValid) {
      try {
        console.log(`Generating sample video: ${sample.filename}`);
        let lavfiFilter = 'testsrc=duration=3:size=640x360:rate=24';
        if (sample.id === 'sample_fluid') {
          lavfiFilter = 'smptebars=duration=5:size=854x480:rate=30';
        } else if (sample.id === 'sample_geometry') {
          lavfiFilter = 'testsrc2=duration=4:size=1280x720:rate=30';
        } else if (sample.id === 'sample_cinema_1080p') {
          lavfiFilter = 'testsrc=duration=10:size=1920x1080:rate=30';
        } else if (sample.id === 'sample_ultra_1440p') {
          lavfiFilter = 'testsrc2=duration=5:size=2560x1440:rate=60';
        }

        await execAsync(
          `"${FFMPEG_PATH}" -y -f lavfi -i "${lavfiFilter}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${videoPath}"`
        );
      } catch (err) {
        console.error(`Error generating sample video ${sample.filename}:`, err);
      }
    }

    // Register metadata
    videoRegistry[sample.id] = {
      video_id: sample.id,
      filename: sample.filename,
      duration_seconds: sample.duration,
      width: parseInt(sample.resolution.split('x')[0], 10),
      height: parseInt(sample.resolution.split('x')[1], 10),
      frame_rate: sample.fps,
      total_frames: sample.total_frames,
      file_size_bytes: fs.existsSync(videoPath) ? fs.statSync(videoPath).size : 1024 * 1024,
      url: `/uploads/${sample.filename}`,
      is_sample: true,
    };
  }
}

// Extract video metadata using ffprobe / ffmpeg
export async function getVideoMetadata(filePath: string, videoId: string, originalFilename: string): Promise<VideoMetadata> {
  try {
    const stats = fs.statSync(filePath);
    const ffprobeCmd = `"${FFPROBE_PATH}" -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of json "${filePath}"`;
    const { stdout } = await execAsync(ffprobeCmd);
    const data = JSON.parse(stdout);
    const stream = data.streams && data.streams[0] ? data.streams[0] : {};

    const width = stream.width || 1280;
    const height = stream.height || 720;
    let duration = parseFloat(stream.duration || '5.0');
    let fps = 30;

    if (stream.r_frame_rate) {
      const parts = stream.r_frame_rate.split('/');
      if (parts.length === 2 && parseFloat(parts[1]) > 0) {
        fps = Math.round(parseFloat(parts[0]) / parseFloat(parts[1]));
      } else {
        fps = Math.round(parseFloat(parts[0])) || 30;
      }
    }

    let totalFrames = parseInt(stream.nb_frames || '0', 10);
    if (!totalFrames || isNaN(totalFrames)) {
      totalFrames = Math.round(duration * fps);
    }

    const metadata: VideoMetadata = {
      video_id: videoId,
      filename: originalFilename,
      duration_seconds: Math.round(duration * 10) / 10,
      width,
      height,
      frame_rate: fps,
      total_frames: totalFrames,
      file_size_bytes: stats.size,
      url: `/uploads/${path.basename(filePath)}`,
      is_sample: false,
    };

    videoRegistry[videoId] = metadata;
    return metadata;
  } catch (err) {
    console.warn(`ffprobe failed for ${filePath}, fallback estimating:`, err);
    const stats = fs.statSync(filePath);
    const metadata: VideoMetadata = {
      video_id: videoId,
      filename: originalFilename,
      duration_seconds: 5.0,
      width: 1280,
      height: 720,
      frame_rate: 30,
      total_frames: 150,
      file_size_bytes: stats.size,
      url: `/uploads/${path.basename(filePath)}`,
      is_sample: false,
    };
    videoRegistry[videoId] = metadata;
    return metadata;
  }
}

// Extract video frames into PNG images in temp_frames/{taskId}
export async function extractFrames(videoId: string, taskId: string): Promise<{ totalFrames: number; extractTimeMs: number }> {
  const meta = videoRegistry[videoId];
  if (!meta) {
    throw new Error('Video file not found');
  }

  const sampleFilename = meta.filename;
  let videoPath = path.join(UPLOADS_DIR, sampleFilename);
  if (!fs.existsSync(videoPath)) {
    // Check if filename is different
    const matchingFiles = fs.readdirSync(UPLOADS_DIR).filter((f) => f.includes(videoId));
    if (matchingFiles.length > 0) {
      videoPath = path.join(UPLOADS_DIR, matchingFiles[0]);
    } else {
      throw new Error('Video file not found');
    }
  }

  const taskFramesDir = path.join(TEMP_FRAMES_DIR, taskId);
  if (!fs.existsSync(taskFramesDir)) {
    fs.mkdirSync(taskFramesDir, { recursive: true });
  }

  const startTime = Date.now();
  const outputPattern = path.join(taskFramesDir, 'frame_%04d.png');

  // Scale resolution to max 1280x720 for fast processing
  const cmd = `"${FFMPEG_PATH}" -y -i "${videoPath}" -vf "scale='min(1280,iw)':-2" "${outputPattern}"`;
  await execAsync(cmd);

  const extractedFiles = fs.readdirSync(taskFramesDir).filter((f) => f.endsWith('.png'));
  const extractTimeMs = Date.now() - startTime;

  // Update total frames if count differs
  if (extractedFiles.length > 0) {
    meta.total_frames = extractedFiles.length;
  }

  return {
    totalFrames: extractedFiles.length,
    extractTimeMs,
  };
}

// Reconstruct processed PNG frames into MP4 video
export async function reconstructVideo(
  taskId: string,
  outputSubDir: string,
  fps: number,
  outputFilename: string
): Promise<string> {
  const framesDir = path.join(OUTPUT_DIR, outputSubDir);
  const inputPattern = path.join(framesDir, 'frame_%04d.png');
  const finalVideoPath = path.join(OUTPUT_DIR, outputFilename);

  const cmd = `"${FFMPEG_PATH}" -y -framerate ${fps} -i "${inputPattern}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${finalVideoPath}"`;
  await execAsync(cmd);

  return `/output/${outputFilename}`;
}
