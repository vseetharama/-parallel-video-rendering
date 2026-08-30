import React from 'react';
import { motion } from 'motion/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { Gauge, Zap, Clock, Activity, Download, Table, Database } from 'lucide-react';
import { PerformanceMetrics, MongoStatus } from '../types';
import { formatHumanTimestamp } from '../utils/dateUtils';

interface DashboardSectionProps {
  currentMetrics: PerformanceMetrics | null;
  history: PerformanceMetrics[];
  onExportCSV: () => void;
  mongoStatus?: MongoStatus | null;
}

export const DashboardSection: React.FC<DashboardSectionProps> = ({
  currentMetrics,
  history,
  onExportCSV,
  mongoStatus,
}) => {
  // Generate multi-thread speedup comparison data
  const threadDataMap: Record<number, { threads: string; executionTime: number; speedup: number; idealSpeedup: number; efficiency: number }> = {};

  // Default thread counts 1, 2, 4, 8
  [1, 2, 4, 8].forEach((t) => {
    threadDataMap[t] = {
      threads: `${t} Thread${t > 1 ? 's' : ''}`,
      executionTime: 0,
      speedup: t === 1 ? 1.0 : 0,
      idealSpeedup: t,
      efficiency: 1.0,
    };
  });

  // Populate from history
  history.forEach((m) => {
    if (threadDataMap[m.thread_count]) {
      threadDataMap[m.thread_count].executionTime = m.execution_time_ms;
      threadDataMap[m.thread_count].speedup = m.speedup;
      threadDataMap[m.thread_count].efficiency = Math.round(m.efficiency * 100);
    }
  });

  // If threadDataMap[1].executionTime is 0 but we have threadDataMap[4], estimate thread 1 execution time
  const baseline4 = history.find((h) => h.thread_count === 4);
  const baseline1 = history.find((h) => h.thread_count === 1);

  if (baseline4 && !baseline1) {
    const est1 = Math.round(baseline4.execution_time_ms * baseline4.speedup);
    threadDataMap[1].executionTime = est1;
    threadDataMap[1].speedup = 1.0;
    threadDataMap[1].efficiency = 100;
  }

  const chartData = Object.values(threadDataMap).filter((d) => d.executionTime > 0 || d.threads === '1 Thread');

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-4 gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
            <Gauge className="w-5 h-5 text-indigo-400" />
            <span>5. Parallel Computing Performance Metrics & Dashboard</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time execution time, speedup curve (S_p = T_1 / T_p), parallel efficiency (E_p = S_p / p), and OpenMP strategy comparison.
          </p>
        </div>

        <motion.button
          whileHover={history.length > 0 ? { scale: 1.05, y: -2 } : {}}
          whileTap={history.length > 0 ? { scale: 0.95 } : {}}
          onClick={onExportCSV}
          disabled={history.length === 0}
          className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Report</span>
        </motion.button>
      </div>

      {/* KPI Cards */}
      {currentMetrics ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            whileHover={{ y: -3 }}
            className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-4 text-center shadow-lg hover:border-indigo-500/50 transition-all"
          >
            <div className="flex items-center justify-center space-x-1.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Execution Time</span>
            </div>
            <div className="text-2xl font-black font-mono text-slate-100 mt-2">
              {currentMetrics.execution_time_ms} <span className="text-xs font-normal text-slate-400">ms</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              Total processing latency
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            whileHover={{ y: -3 }}
            className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-4 text-center shadow-lg hover:border-amber-500/50 transition-all"
          >
            <div className="flex items-center justify-center space-x-1.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Processing FPS</span>
            </div>
            <div className="text-2xl font-black font-mono text-amber-300 mt-2">
              {currentMetrics.fps} <span className="text-xs font-normal text-slate-400">fps</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              {currentMetrics.total_frames} frames decoded & filtered
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.15 }}
            whileHover={{ y: -3 }}
            className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-4 text-center shadow-lg hover:border-emerald-500/50 transition-all"
          >
            <div className="flex items-center justify-center space-x-1.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>Speedup (Sp)</span>
            </div>
            <div className="text-2xl font-black font-mono text-emerald-400 mt-2">
              {currentMetrics.speedup}x
            </div>
            <div className="text-[10px] text-emerald-300/80 mt-1 font-mono">
              T1 / Tp ratio
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            whileHover={{ y: -3 }}
            className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-4 text-center shadow-lg hover:border-indigo-500/50 transition-all"
          >
            <div className="flex items-center justify-center space-x-1.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
              <Gauge className="w-3.5 h-3.5 text-indigo-400" />
              <span>Efficiency (Ep)</span>
            </div>
            <div className="text-2xl font-black font-mono text-indigo-300 mt-2">
              {Math.round(currentMetrics.efficiency * 100)}%
            </div>
            <div className="text-[10px] text-indigo-300/80 mt-1 font-mono">
              Thread utilization factor
            </div>
          </motion.div>
        </div>
      ) : (
        <div className="bg-slate-800/30 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
          Run a sequential or parallel rendering task above to populate live performance cards and benchmark charts.
        </div>
      )}

      {/* Visual Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Execution Time vs Thread Count */}
        <div className="bg-slate-800/40 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-200">Execution Time vs OpenMP Thread Count</h3>
            <span className="text-[10px] font-mono text-slate-400">Lower is better (ms)</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="threads" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  labelStyle={{ color: '#f8fafc', fontWeight: 'bold' }}
                />
                <Bar dataKey="executionTime" name="Execution Time (ms)" fill="#6366f1" radius={[8, 8, 0, 0]} isAnimationActive={true} animationDuration={1000} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Speedup Curve vs Ideal Speedup */}
        <div className="bg-slate-800/40 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-200">Speedup Curve (Sp = T1 / Tp)</h3>
            <span className="text-[10px] font-mono text-indigo-400">Comparing Actual vs Ideal Speedup</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="threads" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="speedup" name="Actual Speedup" stroke="#10b981" strokeWidth={3} dot={{ r: 5 }} isAnimationActive={true} animationDuration={1000} />
                <Line type="monotone" dataKey="idealSpeedup" name="Ideal Linear Speedup" stroke="#64748b" strokeDasharray="5 5" strokeWidth={2} isAnimationActive={true} animationDuration={1000} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Historical Runs Comparison Table */}
      {history.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-slate-200 flex items-center space-x-2">
              <Table className="w-4 h-4 text-indigo-400" />
              <span>Benchmark Runs History ({history.length} Runs)</span>
            </h3>

            {/* MongoDB Atlas Status Pill */}
            <div className="flex items-center space-x-2 text-xs">
              {mongoStatus?.connected ? (
                <span className="flex items-center space-x-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full font-medium">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>MongoDB Atlas Connected ({mongoStatus.dbName || 'cluster'})</span>
                </span>
              ) : mongoStatus?.configured ? (
                <span className="flex items-center space-x-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full font-medium" title={mongoStatus.error}>
                  <Database className="w-3.5 h-3.5 text-amber-400" />
                  <span>MongoDB Atlas Connecting...</span>
                </span>
              ) : (
                <span className="flex items-center space-x-1.5 px-3 py-1 bg-slate-800 border border-slate-700/60 text-slate-400 rounded-full font-medium">
                  <Database className="w-3.5 h-3.5 text-slate-400" />
                  <span>MongoDB Storage Ready (Set MONGODB_URI in secrets)</span>
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-2.5 rounded-l-lg">Task ID</th>
                  <th className="p-2.5">Date & Time</th>
                  <th className="p-2.5">Mode</th>
                  <th className="p-2.5">Threads</th>
                  <th className="p-2.5">Strategy</th>
                  <th className="p-2.5">Filters</th>
                  <th className="p-2.5">Time (ms)</th>
                  <th className="p-2.5">FPS</th>
                  <th className="p-2.5">Speedup</th>
                  <th className="p-2.5 rounded-r-lg">Efficiency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {history.map((h, index) => (
                  <motion.tr
                    key={h.task_id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="p-2.5 text-indigo-300 font-bold">{h.task_id}</td>
                    <td className="p-2.5 text-slate-400 text-[11px] font-mono whitespace-nowrap">
                      {formatHumanTimestamp(h.timestamp)}
                    </td>
                    <td className="p-2.5 capitalize">{h.rendering_mode}</td>
                    <td className="p-2.5 font-bold text-white">{h.thread_count}</td>
                    <td className="p-2.5 uppercase text-slate-400">{h.scheduling_strategy}</td>
                    <td className="p-2.5 text-slate-400">{h.filters_applied.join(', ')}</td>
                    <td className="p-2.5 font-bold text-slate-100">{h.execution_time_ms}</td>
                    <td className="p-2.5 text-amber-300">{h.fps}</td>
                    <td className="p-2.5 font-bold text-emerald-400">{h.speedup}x</td>
                    <td className="p-2.5 text-indigo-300">{Math.round(h.efficiency * 100)}%</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
