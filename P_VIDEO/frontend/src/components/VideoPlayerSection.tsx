import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Download, Film, CheckCircle, Split, Eye, RefreshCw, AlertCircle } from 'lucide-react';
import { VideoMetadata, PerformanceMetrics } from '../types';

interface VideoPlayerSectionProps {
  originalVideo: VideoMetadata;
  metrics: PerformanceMetrics;
}

export const VideoPlayerSection: React.FC<VideoPlayerSectionProps> = ({
  originalVideo,
  metrics,
}) => {
  const [viewMode, setViewMode] = useState<'sideBySide' | 'processedOnly'>('sideBySide');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [origError, setOrigError] = useState<boolean>(false);
  const [procError, setProcError] = useState<boolean>(false);

  const origVideoRef = useRef<HTMLVideoElement>(null);
  const procVideoRef = useRef<HTMLVideoElement>(null);

  const processedVideoUrl = metrics?.video_path
    ? `${metrics.video_path}${metrics.video_path.includes('?') ? '&' : '?'}task=${metrics.task_id}`
    : '';
  const originalVideoUrl = originalVideo.url || (originalVideo.filename ? `/uploads/${originalVideo.filename}` : '');

  const isGrayscale = metrics.filters_applied.includes('grayscale');
  const filtersText = metrics.filters_applied.join(', ') || 'Standard Filters';

  const togglePlayPause = () => {
    const nextState = !isPlaying;
    setIsPlaying(nextState);

    if (origVideoRef.current) {
      if (nextState) {
        origVideoRef.current.play().catch(() => {});
      } else {
        origVideoRef.current.pause();
      }
    }

    if (procVideoRef.current) {
      if (nextState) {
        procVideoRef.current.play().catch(() => {});
      } else {
        procVideoRef.current.pause();
      }
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (origVideoRef.current) origVideoRef.current.muted = nextMuted;
    if (procVideoRef.current) procVideoRef.current.muted = nextMuted;
  };

  const restartVideos = () => {
    setOrigError(false);
    setProcError(false);
    if (origVideoRef.current) {
      origVideoRef.current.currentTime = 0;
      origVideoRef.current.load();
      origVideoRef.current.play().catch(() => {});
    }
    if (procVideoRef.current) {
      procVideoRef.current.currentTime = 0;
      procVideoRef.current.load();
      procVideoRef.current.play().catch(() => {});
    }
    setIsPlaying(true);
  };

  // Synchronize play and muted status when metrics, URLs, or view mode change
  useEffect(() => {
    setIsPlaying(true);
    setOrigError(false);
    setProcError(false);

    if (!processedVideoUrl) {
      setProcError(true);
      return;
    }

    const timer = setTimeout(() => {
      if (origVideoRef.current) {
        origVideoRef.current.currentTime = 0;
        origVideoRef.current.muted = isMuted;
        origVideoRef.current.load();
        origVideoRef.current.play().catch(() => {});
      }
      if (procVideoRef.current) {
        procVideoRef.current.currentTime = 0;
        procVideoRef.current.muted = isMuted;
        procVideoRef.current.load();
        procVideoRef.current.play().catch(() => {});
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [processedVideoUrl, originalVideoUrl, isMuted, viewMode]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-4 gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
            <Film className="w-5 h-5 text-indigo-400" />
            <span>4. Processed Video Output Comparison Player</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Compare original video frames with OpenMP filtered results ({filtersText}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Synchronized Play/Pause & Reset Bar */}
          <div className="flex items-center space-x-1.5 bg-slate-800 p-1 rounded-xl border border-slate-700/60 text-xs">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={togglePlayPause}
              className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg flex items-center space-x-1 font-semibold transition-all cursor-pointer shadow-sm"
              title={isPlaying ? 'Pause Both Videos' : 'Play Both Videos'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? 'Pause Both' : 'Play Both'}</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={restartVideos}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700/60 rounded-lg transition-all cursor-pointer"
              title="Restart Both Videos from Beginning"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={toggleMute}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700/60 rounded-lg transition-all cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </motion.button>
          </div>

          <div className="bg-slate-800 p-1 rounded-xl border border-slate-700/60 flex items-center space-x-1 text-xs">
            <button
              onClick={() => setViewMode('sideBySide')}
              className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 font-medium transition-all cursor-pointer ${
                viewMode === 'sideBySide'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Split className="w-3.5 h-3.5" />
              <span>Side-by-Side</span>
            </button>
            <button
              onClick={() => setViewMode('processedOnly')}
              className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 font-medium transition-all cursor-pointer ${
                viewMode === 'processedOnly'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Processed Only</span>
            </button>
          </div>

          <motion.a
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            href={processedVideoUrl}
            download={`processed_video_${metrics.task_id}_${metrics.filters_applied.join('_')}.mp4`}
            className="flex items-center space-x-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export MP4</span>
          </motion.a>
        </div>
      </div>

      {/* Video View Grid */}
      <motion.div
        layout
        className={`grid gap-4 ${
          viewMode === 'sideBySide' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-3xl mx-auto'
        }`}
      >
        {/* Original Input Video */}
        <AnimatePresence>
          {viewMode === 'sideBySide' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-3 space-y-2 shadow-lg"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span className="flex items-center space-x-1.5 text-indigo-300">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping inline-block"></span>
                  <span>Original Input Video (Color Preserved)</span>
                </span>
                <span className="font-mono text-slate-400">
                  {originalVideo.width}x{originalVideo.height} • {originalVideo.frame_rate} FPS
                </span>
              </div>
              <div className="aspect-video bg-black rounded-xl overflow-hidden border border-slate-800 relative shadow-inner flex items-center justify-center">
                {origError ? (
                  <div className="p-4 text-center space-y-2">
                    <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                    <p className="text-xs text-slate-300">Original video stream temporarily unreachable.</p>
                    <button
                      onClick={restartVideos}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium inline-flex items-center space-x-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Reload Stream</span>
                    </button>
                  </div>
                ) : (
                  <video
                    key={originalVideoUrl}
                    ref={origVideoRef}
                    controls
                    autoPlay
                    muted={isMuted}
                    loop
                    playsInline
                    onError={() => setOrigError(true)}
                    className="w-full h-full object-contain"
                  >
                    <source src={originalVideoUrl} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Processed Filtered Video */}
        <motion.div
          layout
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="bg-slate-800/60 border border-indigo-500/40 rounded-2xl p-3 space-y-2 shadow-lg shadow-indigo-500/5"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-300">
            <span className="flex items-center space-x-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>OpenMP Filtered Result ({metrics.thread_count} Threads)</span>
            </span>
            <div className="flex items-center space-x-2">
              {isGrayscale ? (
                <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-mono">
                  B&W (Grayscale)
                </span>
              ) : (
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-mono">
                  Color Preserved
                </span>
              )}
              <span className="font-mono text-emerald-400 font-bold">
                {metrics.execution_time_ms} ms ({metrics.fps} FPS)
              </span>
            </div>
          </div>
          <div className="aspect-video bg-black rounded-xl overflow-hidden border border-indigo-500/20 relative shadow-inner flex items-center justify-center">
            {procError || !processedVideoUrl ? (
              <div className="p-4 text-center space-y-2">
                <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                <p className="text-xs text-slate-300">
                  {processedVideoUrl
                    ? 'Processed video output could not be loaded. Please reload the stream.'
                    : 'Processed video output is not available for this task yet.'}
                </p>
                <button
                  onClick={restartVideos}
                  className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium inline-flex items-center space-x-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reload Stream</span>
                </button>
              </div>
            ) : (
              <video
                key={processedVideoUrl}
                ref={procVideoRef}
                controls
                autoPlay
                muted={isMuted}
                loop
                playsInline
                onError={() => setProcError(true)}
                className="w-full h-full object-contain"
              >
                <source src={processedVideoUrl} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};
