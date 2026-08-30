import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, BookOpen, Code2, Calculator, Cpu, Layers, Copy, Check, Terminal, FileCode } from 'lucide-react';

interface OpenMPTheoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OpenMPTheoryModal: React.FC<OpenMPTheoryModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'cpp_code' | 'theory'>('cpp_code');
  const [parallelFraction, setParallelFraction] = useState<number>(0.85);
  const [threadsCount, setThreadsCount] = useState<number>(4);
  const [copied, setCopied] = useState<boolean>(false);

  // Amdahl's Law calculation: Speedup = 1 / ((1 - p) + p / s)
  const amdahlSpeedup = 1 / (1 - parallelFraction + parallelFraction / threadsCount);
  const maxTheoreticalSpeedup = 1 / (1 - parallelFraction);

  const cppCodeSnippet = `/**
 * OpenMP C++ Parallel Video Frame Filter Engine
 * Course: BCS702 Parallel Computing
 * Compile: g++ -O3 -std=c++17 -fopenmp openmp_renderer.cpp -o openmp_renderer
 */

#include <iostream>
#include <vector>
#include <string>
#include <chrono>
#include <cmath>

#ifdef _OPENMP
#include <omp.h>
#endif

struct Pixel { unsigned char r, g, b; };
struct Image { int width, height; std::vector<Pixel> data; };

// 1. Parallel Grayscale Filter
void apply_grayscale_parallel(Image& img, int num_threads) {
    int total_pixels = img.width * img.height;

    #pragma omp parallel for num_threads(num_threads) schedule(runtime)
    for (int i = 0; i < total_pixels; ++i) {
        Pixel& p = img.data[i];
        unsigned char gray = static_cast<unsigned char>(0.299 * p.r + 0.587 * p.g + 0.114 * p.b);
        p.r = p.g = p.b = gray;
    }
}

// 2. Parallel Sobel 3x3 Edge Detection Filter
void apply_sobel_edge_parallel(const Image& src, Image& dst, int num_threads) {
    int w = src.width, h = src.height;
    int Gx[3][3] = {{-1, 0, 1}, {-2, 0, 2}, {-1, 0, 1}};
    int Gy[3][3] = {{-1, -2, -1}, { 0,  0,  0}, { 1,  2,  1}};

    #pragma omp parallel for num_threads(num_threads) schedule(runtime) collapse(2)
    for (int y = 1; y < h - 1; ++y) {
        for (int x = 1; x < w - 1; ++x) {
            float val_x = 0.0f, val_y = 0.0f;
            for (int ky = -1; ky <= 1; ++ky) {
                for (int kx = -1; kx <= 1; ++kx) {
                    const Pixel& p = src.data[(y + ky) * w + (x + kx)];
                    float gray = 0.299f * p.r + 0.587f * p.g + 0.114f * p.b;
                    val_x += gray * Gx[ky + 1][kx + 1];
                    val_y += gray * Gy[ky + 1][kx + 1];
                }
            }
            float magnitude = std::sqrt(val_x * val_x + val_y * val_y);
            unsigned char edge = static_cast<unsigned char>(std::clamp(magnitude, 0.0f, 255.0f));
            dst.data[y * w + x] = {edge, edge, edge};
        }
    }
}

int main() {
    int num_threads = 4;
    int num_frames = 100;
    
    #pragma omp parallel for num_threads(num_threads) schedule(runtime)
    for (int f = 0; f < num_frames; ++f) {
        Image frame(1280, 720);
        Image output(1280, 720);
        apply_grayscale_parallel(frame, num_threads);
        apply_sobel_edge_parallel(frame, output, num_threads);
    }
    return 0;
}`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(cppCodeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl text-slate-200 space-y-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-indigo-600/20 border border-indigo-500/30 rounded-xl text-indigo-400">
                  <Code2 className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
                    <span>BCS702 OpenMP C++ Architecture Reference</span>
                    <span className="px-2 py-0.5 text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
                      C++17 + OpenMP 4.5
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Shared-Memory Multi-Threaded Video Frame Processing Core
                  </p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Tab Navigation */}
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
              <button
                onClick={() => setActiveTab('cpp_code')}
                className={`flex items-center space-x-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  activeTab === 'cpp_code'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileCode className="w-4 h-4" />
                <span>C++ OpenMP Source Code (openmp_renderer.cpp)</span>
              </button>
              <button
                onClick={() => setActiveTab('theory')}
                className={`flex items-center space-x-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  activeTab === 'theory'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>OpenMP Theory & Amdahl's Law Calculator</span>
              </button>
            </div>

            {activeTab === 'cpp_code' ? (
              /* C++ OpenMP Source Code Display */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-xs font-mono text-indigo-300">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    <span>cpp/openmp_renderer.cpp</span>
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className="flex items-center space-x-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 text-xs font-medium transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied C++ Code!' : 'Copy C++ Code'}</span>
                  </button>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto max-h-96">
                  <pre>{cppCodeSnippet}</pre>
                </div>

                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/60 space-y-2">
                  <h4 className="text-xs font-bold text-slate-200 flex items-center space-x-2">
                    <Terminal className="w-4 h-4 text-indigo-400" />
                    <span>Compilation Commands & Build Instructions</span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    You can build and test this C++ OpenMP code locally or on any Linux environment with GCC/Clang:
                  </p>
                  <div className="bg-slate-900 p-3 rounded-lg font-mono text-xs text-amber-300 border border-slate-800 space-y-1">
                    <div># Option 1: Build using Makefile</div>
                    <div className="text-slate-300">cd cpp && make</div>
                    <div className="mt-2"># Option 2: Build manually with GCC g++</div>
                    <div className="text-slate-300">g++ -O3 -std=c++17 -fopenmp cpp/openmp_renderer.cpp -o openmp_renderer</div>
                    <div className="mt-2"># Option 3: Run OpenMP binary with custom threads</div>
                    <div className="text-slate-300">OMP_NUM_THREADS=8 ./openmp_renderer</div>
                  </div>
                </div>
              </div>
            ) : (
              /* Theory & Calculator */
              <div className="space-y-6">
                {/* Amdahl's Law Calculator */}
                <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-4 space-y-4">
                  <h3 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
                    <Calculator className="w-4 h-4 text-emerald-400" />
                    <span>Interactive Amdahl's Law Calculator</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Amdahl's law models theoretical speedup when parallelizing a proportion P of a program across N threads:
                    <span className="font-mono text-emerald-300 block mt-1">
                      S(N) = 1 / ((1 - P) + P / N)
                    </span>
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                        <span>Parallelizable Portion (P)</span>
                        <span className="font-mono text-emerald-400">{Math.round(parallelFraction * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="0.99"
                        step="0.01"
                        value={parallelFraction}
                        onChange={(e) => setParallelFraction(parseFloat(e.target.value))}
                        className="w-full accent-emerald-500 bg-slate-700 h-2 rounded-lg"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                        <span>Thread Count (N)</span>
                        <span className="font-mono text-emerald-400">{threadsCount} Threads</span>
                      </div>
                      <div className="flex space-x-2">
                        {[1, 2, 4, 8].map((n) => (
                          <button
                            key={n}
                            onClick={() => setThreadsCount(n)}
                            className={`flex-1 py-1 text-xs font-mono rounded-lg border font-bold ${
                              threadsCount === n
                                ? 'bg-emerald-600 border-emerald-500 text-white'
                                : 'bg-slate-800 border-slate-700 text-slate-400'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 font-mono text-xs">
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/60 text-center">
                      <div className="text-[10px] text-slate-400 font-sans uppercase">Expected Speedup ({threadsCount} Cores)</div>
                      <div className="text-xl font-bold text-emerald-400 mt-1">{amdahlSpeedup.toFixed(2)}x</div>
                    </div>
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/60 text-center">
                      <div className="text-[10px] text-slate-400 font-sans uppercase">Theoretical Limit (N → ∞)</div>
                      <div className="text-xl font-bold text-indigo-400 mt-1">{maxTheoreticalSpeedup.toFixed(2)}x</div>
                    </div>
                  </div>
                </div>

                {/* OpenMP Scheduling Strategies */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60 space-y-1">
                    <h4 className="font-bold text-slate-100 flex items-center space-x-1.5">
                      <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Static Scheduling</span>
                    </h4>
                    <p className="text-slate-400 text-[11px]">
                      Divides iteration space into fixed, equal chunks before execution starts. Minimal synchronization overhead. Best for uniform frame processing work.
                    </p>
                  </div>

                  <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60 space-y-1">
                    <h4 className="font-bold text-slate-100 flex items-center space-x-1.5">
                      <Layers className="w-3.5 h-3.5 text-amber-400" />
                      <span>Dynamic Scheduling</span>
                    </h4>
                    <p className="text-slate-400 text-[11px]">
                      Assigns small chunks to threads on-demand from a shared queue as threads finish work. Excellent for load balancing when frame complexity varies widely.
                    </p>
                  </div>

                  <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/60 space-y-1">
                    <h4 className="font-bold text-slate-100 flex items-center space-x-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Guided Scheduling</span>
                    </h4>
                    <p className="text-slate-400 text-[11px]">
                      Starts with large chunk sizes and exponentially decreases chunk sizes as execution progresses. Balances low overhead with effective load balancing.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
