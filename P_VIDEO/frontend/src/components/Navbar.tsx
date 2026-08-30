import React from 'react';
import { motion } from 'motion/react';
import { Cpu, BookOpen, Database, CheckCircle2, AlertCircle } from 'lucide-react';

interface NavbarProps {
  onOpenTheory: () => void;
  completedTasksCount?: number;
  mongoStatus?: {
    connected: boolean;
    database?: string;
  };
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenTheory, mongoStatus }) => {
  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 shadow-lg px-4 sm:px-6 py-3"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <motion.div
            whileHover={{ scale: 1.08, rotate: 5 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-400 shadow-sm shrink-0"
          >
            <Cpu className="w-5 h-5" />
          </motion.div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-bold text-slate-100 tracking-tight whitespace-nowrap">
                Parallel Video Rendering Platform
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full animate-pulseSoft shrink-0">
                C++17 + OpenMP Engine
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              BCS702 Parallel Computing • Express REST API • C++ OpenMP Architecture
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* MongoDB Atlas / In-Memory Status Indicator */}
          {mongoStatus && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                mongoStatus.connected
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">
                {mongoStatus.connected ? 'MongoDB Atlas' : 'MongoDB In-Memory'}
              </span>
              {mongoStatus.connected ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 animate-pulseSoft shrink-0" />
              )}
            </motion.div>
          )}

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenTheory}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden xs:inline">OpenMP C++ Code & Theory</span>
            <span className="xs:hidden">Code & Theory</span>
          </motion.button>
        </div>
      </div>
    </motion.nav>
  );
};

