import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  ensureDirectoriesExist,
  initSampleVideos,
  UPLOADS_DIR,
  OUTPUT_DIR,
  REPORTS_DIR,
} from './services/videoService';
import { initDatabase } from './services/databaseService';
import videoRoutes from './routes/videoRoutes';
import renderingRoutes from './routes/renderingRoutes';
import dbRoutes from './routes/dbRoutes';
import historyRoutes from './routes/historyRoutes';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '2000mb' }));
app.use(express.urlencoded({ limit: '2000mb', extended: true }));

// Ensure folders exist and prepare sample videos and database connection
ensureDirectoriesExist();
initSampleVideos().catch((err) => console.error('Error initializing sample videos:', err));
initDatabase().catch((err) => console.error('Error connecting to database:', err));

// Serve uploads, output, and reports static directories
app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/output', express.static(OUTPUT_DIR));
app.use('/reports', express.static(REPORTS_DIR));

// Mount API routes
app.use('/api', videoRoutes);
app.use('/api', renderingRoutes);
app.use('/api', dbRoutes);
app.use('/api', historyRoutes);

// Explicit API 404 handler to prevent HTML fallthrough
app.use('/api/*', (req: Request, res: Response) => {
  return res.status(404).json({
    status: 'error',
    error: `API route ${req.originalUrl} not found`,
    status_code: 404,
  });
});

// Global Express API error handler
app.use((err: any, req: Request, res: Response, next: any) => {
  console.error('Express API Error:', err);
  return res.status(err.status || 500).json({
    status: 'error',
    error: err.message || 'Internal Server Error',
    status_code: err.status || 500,
  });
});

// Start Express server with Vite middleware in dev mode
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const viteConfigFile = path.join(process.cwd(), 'frontend', 'vite.config.ts');
    const vite = await createViteServer({
      configFile: viteConfigFile,
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'frontend', 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Parallel Video Rendering System server running on http://0.0.0.0:${PORT}`);
  });
}

start();
