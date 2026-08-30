import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Navbar } from './components/Navbar';
import { UploadSection } from './components/UploadSection';
import { ConfigPanel } from './components/ConfigPanel';
import { ProgressSection } from './components/ProgressSection';
import { VideoPlayerSection } from './components/VideoPlayerSection';
import { DashboardSection } from './components/DashboardSection';
import { OpenMPTheoryModal } from './components/OpenMPTheoryModal';
import { VideoMetadata, RenderingConfig, PerformanceMetrics, MongoStatus } from './types';

export default function App() {
  const [selectedVideo, setSelectedVideo] = useState<VideoMetadata | null>(null);
  const [currentConfig, setCurrentConfig] = useState<RenderingConfig | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [currentMetrics, setCurrentMetrics] = useState<PerformanceMetrics | null>(null);
  const [history, setHistory] = useState<PerformanceMetrics[]>([]);
  const [mongoStatus, setMongoStatus] = useState<MongoStatus | null>(null);
  const [isTheoryModalOpen, setIsTheoryModalOpen] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch benchmark runs history and MongoDB status
  const refreshHistoryAndDbStatus = async () => {
    try {
      const [histRes, dbRes] = await Promise.all([
        fetch('/api/history').then((r) => r.json()).catch(() => null),
        fetch('/api/db/status').then((r) => r.json()).catch(() => null),
      ]);

      if (histRes && histRes.status === 'success' && Array.isArray(histRes.history)) {
        setHistory(histRes.history);
      }
      if (dbRes && dbRes.status === 'success' && dbRes.mongodb) {
        setMongoStatus(dbRes.mongodb);
      }
    } catch (e) {
      console.error('Failed to refresh history or DB status:', e);
    }
  };

  // Auto-select initial sample video on mount if none selected & load history
  useEffect(() => {
    refreshHistoryAndDbStatus();

    fetch('/api/videos/samples')
      .then((res) => res.text())
      .then((text) => JSON.parse(text))
      .then((data) => {
        if (data.status === 'success' && data.samples && data.samples.length > 0) {
          const first = data.samples[0];
          setSelectedVideo(
            first.metadata || {
              video_id: first.id,
              filename: first.filename,
              duration_seconds: first.duration,
              width: parseInt(first.resolution.split('x')[0], 10),
              height: parseInt(first.resolution.split('x')[1], 10),
              frame_rate: first.fps,
              total_frames: first.total_frames,
              url: `/uploads/${first.filename}`,
              is_sample: true,
            }
          );
        }
      })
      .catch((err) => console.error('Failed to load initial video sample:', err));
  }, []);

  const handleStartRendering = async (config: RenderingConfig) => {
    setErrorMessage(null);
    setCurrentConfig(config);
    setIsProcessing(true);
    setCurrentMetrics(null);
    setActiveTaskId(null);

    try {
      const res = await fetch('/api/rendering/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      const text = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new Error(`Server returned status ${res.status}. Failed to start rendering task.`);
      }

      if (!res.ok || data.status === 'error') {
        setErrorMessage(data.error || 'Failed to start rendering task');
        setIsProcessing(false);
        return;
      }

      setActiveTaskId(data.task_id);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error communicating with rendering backend');
      setIsProcessing(false);
    }
  };

  const handleRenderingCompleted = async () => {
    if (!activeTaskId) return;

    try {
      const res = await fetch(`/api/results/${activeTaskId}`);
      const text = await res.text();
      let data: any = {};
      try { data = JSON.parse(text); } catch {}

      if (res.ok && data.status === 'success') {
        const metrics: PerformanceMetrics = {
          task_id: data.task_id,
          video_id: selectedVideo?.video_id || 'unknown',
          filters_applied: data.filters_applied,
          rendering_mode: data.rendering_mode,
          thread_count: data.thread_count,
          scheduling_strategy: data.scheduling_strategy,
          execution_time_ms: data.execution_time_ms,
          fps: data.fps,
          speedup: data.speedup,
          efficiency: data.efficiency,
          video_path: data.video_path,
          timestamp: data.timestamp,
          total_frames: data.total_frames || selectedVideo?.total_frames || 100,
        };

        setCurrentMetrics(metrics);
        setHistory((prev: PerformanceMetrics[]) => [metrics, ...prev.filter((h) => h.task_id !== metrics.task_id)]);
        refreshHistoryAndDbStatus();
      }
    } catch (err) {
      console.error('Error fetching task results:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRenderingFailed = (errorMsg: string) => {
    setErrorMessage(errorMsg);
    setIsProcessing(false);
  };

  const handleExportCSV = async () => {
    try {
      const res = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const text = await res.text();
      let data: any = {};
      try { data = JSON.parse(text); } catch {}

      if (res.ok && data.download_url) {
        window.location.href = data.download_url;
      }
    } catch (err) {
      console.error('Failed to export CSV report:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white">
      {/* Navigation Bar */}
      <Navbar
        onOpenTheory={() => setIsTheoryModalOpen(true)}
        completedTasksCount={history.length}
        mongoStatus={mongoStatus ? { connected: mongoStatus.connected, database: mongoStatus.dbName } : undefined}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Global Error Alert */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              className="bg-rose-500/10 border border-rose-500/30 text-rose-300 px-5 py-4 rounded-2xl flex items-center justify-between text-sm shadow-lg animate-shake"
            >
              <span>⚠️ {errorMessage}</span>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-xs bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 px-3 py-1 rounded-lg transition-colors hover:scale-105 active:scale-95 cursor-pointer"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step 1: Video Source Picker & Uploader */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <UploadSection
            onVideoSelected={(video: VideoMetadata) => {
              setSelectedVideo(video);
              setErrorMessage(null);
            }}
            selectedVideo={selectedVideo}
          />
        </motion.div>

        {/* Step 2: OpenMP Parallel Configuration Panel */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <ConfigPanel
            videoId={selectedVideo?.video_id || null}
            onStartRendering={handleStartRendering}
            isProcessing={isProcessing}
          />
        </motion.div>

        {/* Step 3: Real-time Progress Monitor (active during rendering) */}
        <AnimatePresence>
          {isProcessing && activeTaskId && currentConfig && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              <ProgressSection
                taskId={activeTaskId}
                config={currentConfig}
                onRenderingCompleted={handleRenderingCompleted}
                onRenderingFailed={handleRenderingFailed}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step 4: Video Output Player (when rendering completed) */}
        <AnimatePresence>
          {currentMetrics && selectedVideo && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <VideoPlayerSection
                originalVideo={selectedVideo}
                metrics={currentMetrics}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step 5: Performance Analytics Dashboard */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <DashboardSection
            currentMetrics={currentMetrics}
            history={history}
            onExportCSV={handleExportCSV}
            mongoStatus={mongoStatus}
          />
        </motion.div>
      </main>

      {/* OpenMP C++ Theory Modal */}
      <AnimatePresence>
        {isTheoryModalOpen && (
          <OpenMPTheoryModal
            isOpen={isTheoryModalOpen}
            onClose={() => setIsTheoryModalOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs text-slate-500">
        Parallel Video Rendering System • Course BCS702 Parallel Computing • Built with React, Express, OpenMP & C++
      </footer>
    </div>
  );
}
