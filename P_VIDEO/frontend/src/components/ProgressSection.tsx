import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Clock, Cpu, Square, Zap } from 'lucide-react';
import { ProgressData, RenderingConfig } from '../types';

interface ProgressSectionProps {
  taskId: string;
  config: RenderingConfig;
  onRenderingCompleted: () => void;
  onRenderingFailed: (errorMsg: string) => void;
}

export const ProgressSection: React.FC<ProgressSectionProps> = ({
  taskId,
  config,
  onRenderingCompleted,
  onRenderingFailed,
}) => {
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [isStopping, setIsStopping] = useState<boolean>(false);

  const handleStopTask = async () => {
    setIsStopping(true);
    try {
      const res = await fetch(`/api/rendering/${taskId}/cancel`, { method: 'POST' });
      const text = await res.text();
      let data: any = {};
      try { data = JSON.parse(text); } catch {}
      if (res.ok) {
        onRenderingFailed('Rendering task was stopped by user.');
      } else {
        onRenderingFailed(data.error || 'Failed to stop rendering task.');
      }
    } catch (err: any) {
      onRenderingFailed('Failed to stop rendering task.');
    } finally {
      setIsStopping(false);
    }
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;

    const pollProgress = async () => {
      try {
        const res = await fetch(`/api/rendering/${taskId}/progress`);
        const text = await res.text();
        let data: any = null;
        try { data = JSON.parse(text); } catch {}

        if (res.ok && data) {
          setProgress(data);

          if (data.status === 'completed' || data.progress_percentage >= 100) {
            onRenderingCompleted();
            return;
          }

          if (data.status === 'failed' || data.status === 'cancelled') {
            onRenderingFailed(data.error || 'Rendering task stopped');
            return;
          }
        }
      } catch (err) {
        console.error('Error polling progress:', err);
      }

      // Poll every 500 ms as specified in Requirement 6.1
      timer = setTimeout(pollProgress, 500);
    };

    pollProgress();

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [taskId]);

  const percentage = progress?.progress_percentage ?? 0;
  const completed = progress?.frames_completed ?? 0;
  const total = progress?.total_frames ?? 100;
  const elapsed = progress?.elapsed_seconds ?? 0;

  const threadCount = config.rendering_mode === 'sequential' ? 1 : config.thread_count;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-4 gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
            <Activity className="w-5 h-5 text-indigo-400 animate-pulse" />
            <span>3. Real-Time Frame Rendering Engine Progress</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono">
            Task ID: {taskId} • {config.rendering_mode.toUpperCase()} MODE ({threadCount} Thread{threadCount > 1 ? 's' : ''}) • {config.scheduling_strategy.toUpperCase()} SCHEDULING
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 px-3 py-1 rounded-full text-xs font-mono font-bold shadow-sm">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>{elapsed.toFixed(1)}s Elapsed</span>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleStopTask}
            disabled={isStopping}
            className="flex items-center space-x-1.5 px-3 py-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 rounded-full text-xs font-semibold transition-all cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>{isStopping ? 'Stopping...' : 'Stop Task'}</span>
          </motion.button>
        </div>
      </div>

      {/* Progress Bar Display */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-slate-300 flex items-center space-x-2">
            <span>Frame Processing Pipeline:</span>
            <span className="font-mono text-indigo-400 font-bold">{completed}/{total} frames completed</span>
          </span>
          <span className="font-mono text-indigo-400 font-bold text-sm">{percentage.toFixed(1)}%</span>
        </div>

        {/* Outer Bar */}
        <div className="w-full bg-slate-800 h-4 rounded-full overflow-hidden p-0.5 border border-slate-700/80 shadow-inner">
          <div
            className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-300 ease-out relative overflow-hidden"
            style={{ width: `${Math.max(2, percentage)}%` }}
          >
            <div className="absolute inset-0 shimmer-bg rounded-full" />
          </div>
        </div>
      </div>

      {/* Thread Worker Activity Monitor Grid */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Worker Thread Allocation Matrix (OpenMP Execution)
          </label>
          <span className="text-[11px] font-mono text-indigo-400 flex items-center space-x-1">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>{threadCount} Active Worker{threadCount > 1 ? 's' : ''}</span>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
          {Array.from({ length: threadCount }).map((_, idx) => {
            const isActive = percentage < 100;
            return (
              <motion.div
                key={idx}
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: idx * 0.05 }}
                className={`p-2.5 rounded-xl border text-center transition-all relative overflow-hidden ${
                  isActive
                    ? 'border-indigo-500/60 bg-indigo-500/15 text-indigo-300 shadow-md shadow-indigo-500/10 animate-activeThread'
                    : 'border-slate-800 bg-slate-800/40 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-center space-x-1 text-[10px] font-mono font-bold text-slate-300">
                  <motion.div
                    animate={isActive ? { rotate: [0, 180, 360] } : {}}
                    transition={isActive ? { repeat: Infinity, duration: 3, ease: 'linear' } : {}}
                  >
                    <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  </motion.div>
                  <span>Thread {idx + 1}</span>
                </div>
                <div className="text-[10px] font-mono mt-1 font-bold flex items-center justify-center space-x-1">
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />}
                  <span className={isActive ? 'text-emerald-400' : 'text-slate-500'}>
                    {isActive ? 'ACTIVE' : 'READY'}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
