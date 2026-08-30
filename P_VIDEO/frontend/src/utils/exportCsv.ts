import { PerformanceMetrics } from '../types';
import { formatHumanTimestamp } from './dateUtils';

/**
 * Generates and triggers a CSV file download from performance metrics array
 */
export function exportMetricsToCSV(metricsList: PerformanceMetrics[], filenamePrefix: string = 'benchmark_report'): void {
  if (!metricsList || metricsList.length === 0) {
    return;
  }

  const headers = [
    'rendering_id',
    'filters_applied',
    'thread_count',
    'scheduling_strategy',
    'execution_time_ms',
    'speedup',
    'efficiency',
    'fps',
    'timestamp',
  ];

  const rows = metricsList.map((m) => {
    const filtersApplied = (m.filters_applied || []).join(';') || 'none';
    return [
      m.task_id,
      `"${filtersApplied}"`,
      m.thread_count,
      m.scheduling_strategy,
      m.execution_time_ms,
      m.speedup,
      m.efficiency,
      m.fps,
      `"${formatHumanTimestamp(m.timestamp)}"`,
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filenamePrefix}_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
