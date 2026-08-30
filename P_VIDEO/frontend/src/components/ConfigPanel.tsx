import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sliders, Cpu, Zap, Check, Play } from 'lucide-react';
import {
  FilterType,
  RenderingMode,
  ThreadCount,
  SchedulingStrategy,
  RenderingConfig,
} from '../types';

interface ConfigPanelProps {
  videoId: string | null;
  onStartRendering: (config: RenderingConfig) => void;
  isProcessing: boolean;
}

export const ConfigPanel: React.FC<ConfigPanelProps> = ({
  videoId,
  onStartRendering,
  isProcessing,
}) => {
  const [selectedFilters, setSelectedFilters] = useState<FilterType[]>(['brightness', 'blur']);
  const [mode, setMode] = useState<RenderingMode>('parallel');
  const [threadCount, setThreadCount] = useState<ThreadCount>(4);
  const [strategy, setStrategy] = useState<SchedulingStrategy>('dynamic');
  const [brightness, setBrightness] = useState<number>(10);
  const [contrast, setContrast] = useState<number>(1.2);
  const [validationError, setValidationError] = useState<string | null>(null);

  const toggleFilter = (filter: FilterType) => {
    setSelectedFilters((prev) =>
      prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter]
    );
    setValidationError(null);
  };

  const handleStart = () => {
    if (!videoId) {
      setValidationError('Please select or upload a video source first.');
      return;
    }

    if (selectedFilters.length === 0) {
      setValidationError('Please select at least one rendering filter.');
      return;
    }

    const config: RenderingConfig = {
      video_id: videoId,
      filters: selectedFilters,
      rendering_mode: mode,
      thread_count: mode === 'sequential' ? 1 : threadCount,
      scheduling_strategy: strategy,
      filter_parameters: {
        brightness,
        contrast,
      },
    };

    onStartRendering(config);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
            <Sliders className="w-5 h-5 text-indigo-400" />
            <span>2. Configure OpenMP Parallel Rendering Parameters</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Select image processing filters, thread counts, and OpenMP scheduling algorithms.
          </p>
        </div>
      </div>

      {validationError && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 px-4 py-2.5 rounded-xl text-xs font-medium">
          ⚠️ {validationError}
        </div>
      )}

      {/* Filter Selection Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Rendering Filter Pipeline (Applied in Order)
          </label>
          {selectedFilters.includes('grayscale') ? (
            <span className="text-[11px] font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
              ⚪ Black & White Mode (Grayscale Active)
            </span>
          ) : (
            <span className="text-[11px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
              🎨 Color Preserved Mode
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {[
            { id: 'grayscale', label: 'Grayscale', desc: 'B&W Luminosity' },
            { id: 'blur', label: 'Gaussian Blur', desc: '5x5 Spatial Kernel' },
            { id: 'brightness', label: 'Brightness', desc: 'Linear Shift' },
            { id: 'contrast', label: 'Contrast', desc: 'Contrast Scaling' },
            { id: 'edge_detection', label: 'Edge Detection', desc: 'Sobel Operator' },
          ].map((f) => {
            const isChecked = selectedFilters.includes(f.id as FilterType);
            return (
              <motion.button
                key={f.id}
                type="button"
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => toggleFilter(f.id as FilterType)}
                className={`p-3 rounded-xl border text-left transition-all relative cursor-pointer ${
                  isChecked
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-200 shadow-md shadow-indigo-500/10'
                    : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-xs text-slate-100">{f.label}</span>
                  <motion.div
                    animate={isChecked ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                    className={`w-4 h-4 rounded flex items-center justify-center text-[10px] ${
                      isChecked ? 'bg-indigo-600 text-white' : 'border border-slate-600'
                    }`}
                  >
                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                  </motion.div>
                </div>
                <p className="text-[10px] text-slate-400 font-mono">{f.desc}</p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Filter Adjustments Sliders */}
      <AnimatePresence>
        {(selectedFilters.includes('brightness') || selectedFilters.includes('contrast')) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-hidden"
          >
            {selectedFilters.includes('brightness') && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Brightness Shift</span>
                  <span className="font-mono text-indigo-400">{brightness > 0 ? `+${brightness}` : brightness}</span>
                </div>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={brightness}
                  onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
                  className="w-full accent-indigo-500 bg-slate-700 rounded-lg h-2 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                  <span>-100</span>
                  <span>0</span>
                  <span>+100</span>
                </div>
              </div>
            )}

            {selectedFilters.includes('contrast') && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Contrast Scale</span>
                  <span className="font-mono text-indigo-400">{contrast.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={contrast}
                  onChange={(e) => setContrast(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 bg-slate-700 rounded-lg h-2 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                  <span>0.5x</span>
                  <span>1.0x</span>
                  <span>3.0x</span>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Execution Mode & OpenMP Settings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-slate-800">
        {/* Mode Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Execution Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setMode('sequential')}
              className={`p-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                mode === 'sequential'
                  ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300 shadow-md shadow-indigo-500/10'
                  : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Cpu className="w-4 h-4" />
              <span>Sequential (1 Thread)</span>
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setMode('parallel')}
              className={`p-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                mode === 'parallel'
                  ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300 shadow-md shadow-indigo-500/10'
                  : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Parallel OpenMP</span>
            </motion.button>
          </div>
        </div>

        {/* Thread Count Pills */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            OpenMP Thread Count (omp_set_num_threads)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {([1, 2, 4, 8] as ThreadCount[]).map((t) => (
              <motion.button
                key={t}
                type="button"
                whileHover={mode !== 'sequential' ? { scale: 1.05, y: -1 } : {}}
                whileTap={mode !== 'sequential' ? { scale: 0.95 } : {}}
                disabled={mode === 'sequential'}
                onClick={() => setThreadCount(t)}
                className={`py-2 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer ${
                  mode === 'sequential'
                    ? 'opacity-40 cursor-not-allowed border-slate-800 bg-slate-800/20 text-slate-500'
                    : threadCount === t
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'border-slate-800 bg-slate-800/50 text-slate-300 hover:border-slate-700'
                }`}
              >
                {t} {t === 1 ? 'Thread' : 'Threads'}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Scheduling Strategy */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Workload Scheduling Strategy
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'static', name: 'Static', desc: 'Equal pre-allocation' },
              { id: 'dynamic', name: 'Dynamic', desc: 'Task queue demand' },
              { id: 'guided', name: 'Guided', desc: 'Decreasing chunks' },
            ].map((s) => (
              <motion.button
                key={s.id}
                type="button"
                whileHover={mode !== 'sequential' ? { scale: 1.03 } : {}}
                whileTap={mode !== 'sequential' ? { scale: 0.97 } : {}}
                disabled={mode === 'sequential'}
                onClick={() => setStrategy(s.id as SchedulingStrategy)}
                className={`py-2 px-2 rounded-xl border text-center font-medium text-xs transition-all cursor-pointer ${
                  mode === 'sequential'
                    ? 'opacity-40 cursor-not-allowed border-slate-800 bg-slate-800/20 text-slate-500'
                    : strategy === s.id
                    ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300 font-bold shadow-md shadow-indigo-500/10'
                    : 'border-slate-800 bg-slate-800/50 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div>{s.name}</div>
                <div className="text-[9px] text-slate-500 font-mono mt-0.5">{s.desc}</div>
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Execution Launch Button */}
      <div className="pt-2">
        <motion.button
          whileHover={!isProcessing && videoId ? { scale: 1.01 } : {}}
          whileTap={!isProcessing && videoId ? { scale: 0.99 } : {}}
          onClick={handleStart}
          disabled={isProcessing || !videoId}
          className={`w-full py-4 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 transition-all shadow-xl cursor-pointer ${
            isProcessing || !videoId
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/25 border border-indigo-400/30'
          }`}
        >
          {isProcessing ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Rendering Frame Pipeline in Progress...</span>
            </>
          ) : (
            <>
              <Play className="w-5 h-5 fill-current" />
              <span>
                Start {mode === 'sequential' ? 'Sequential' : `Parallel OpenMP (${threadCount} Threads)`} Rendering Task
              </span>
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
};
