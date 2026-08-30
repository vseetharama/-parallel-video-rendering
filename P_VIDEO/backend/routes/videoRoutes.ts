import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import {
  SAMPLE_VIDEOS,
  videoRegistry,
  UPLOADS_DIR,
  ensureDirectoriesExist,
  getVideoMetadata,
} from '../services/videoService';

const router = Router();

// Configure Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    ensureDirectoriesExist();
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '_' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `vid_${uniqueSuffix}${ext}`);
  },
});

const ALLOWED_EXTENSIONS = ['.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v'];

const upload = multer({
  storage,
  limits: {
    fileSize: 2000 * 1024 * 1024, // 2000 MB (2 GB) max limit
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return cb(new Error('Unsupported video format. Supported formats: MP4, MOV, WEBM, MKV, AVI, M4V'));
    }
    cb(null, true);
  },
});

// API 1: Sample educational videos list
router.get('/videos/samples', (req: Request, res: Response) => {
  res.json({
    status: 'success',
    samples: SAMPLE_VIDEOS.map((s) => ({
      ...s,
      metadata: videoRegistry[s.id],
    })),
  });
});

// API 2: Video upload
router.post('/videos/upload', (req: Request, res: Response) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          status: 'error',
          error: 'File size exceeds maximum allowed size of 2 GB (2000 MB)',
          status_code: 413,
        });
      }
      return res.status(400).json({
        status: 'error',
        error: err.message || 'Unsupported video format. Supported format: MP4',
        status_code: 400,
      });
    }

    const multerReq = req as any;
    if (!multerReq.file) {
      return res.status(400).json({
        status: 'error',
        error: 'No video file uploaded',
        status_code: 400,
      });
    }

    try {
      const filePath = multerReq.file.path;
      const originalName = multerReq.file.originalname;
      const videoId = path.basename(filePath, path.extname(filePath));

      const metadata = await getVideoMetadata(filePath, videoId, originalName);

      return res.status(200).json({
        status: 'success',
        video_id: metadata.video_id,
        filename: metadata.filename,
        duration_seconds: metadata.duration_seconds,
        width: metadata.width,
        height: metadata.height,
        frame_rate: metadata.frame_rate,
        total_frames: metadata.total_frames,
        file_size_bytes: metadata.file_size_bytes,
        url: metadata.url,
      });
    } catch (error: any) {
      return res.status(500).json({
        status: 'error',
        error: error.message || 'Error processing uploaded video',
        status_code: 500,
      });
    }
  });
});

export default router;
