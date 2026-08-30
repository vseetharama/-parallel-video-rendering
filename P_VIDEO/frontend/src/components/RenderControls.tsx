import React from 'react';
import { Play, Settings, Cpu, Layers, Filter } from 'lucide-react';
import { RenderingConfig } from '../types';

interface RenderControlsProps {
  config: RenderingConfig;
  onChangeConfig: (config: RenderingConfig) => void;
  onStartRender: () => void;
  isRendering: boolean;
}

export const RenderControls: React.FC<RenderControlsProps> = ({
  config,
  onChangeConfig,
  onStartRender,
  isRendering
}) => {
  return (
    <div className="card bg-dark text-white border-secondary shadow-sm mb-4">
      <div className="card-header border-secondary d-flex align-items-center gap-2 py-2.5">
        <Settings className="w-4 h-4 text-primary" />
        <h5 className="h6 mb-0 text-white font-weight-bold">OpenMP Parallel Rendering Parameters</h5>
      </div>

      <div className="card-body">
        <div className="row g-3">
          {/* Thread Count Selection */}
          <div className="col-md-4">
            <label className="form-label small text-secondary d-flex align-items-center gap-1.5 font-weight-semibold">
              <Cpu className="w-3.5 h-3.5 text-primary" />
              <span>Thread Count (1, 2, 4, 8)</span>
            </label>
            <div className="btn-group w-100" role="group">
              {[1, 2, 4, 8].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, thread_count: t as any })}
                  className={`btn btn-sm ${
                    config.thread_count === t
                      ? 'btn-primary font-weight-bold'
                      : 'btn-outline-secondary'
                  }`}
                >
                  {t} {t === 1 ? 'Thread' : 'Threads'}
                </button>
              ))}
            </div>
          </div>

          {/* Scheduling Strategy */}
          <div className="col-md-4">
            <label className="form-label small text-secondary d-flex align-items-center gap-1.5 font-weight-semibold">
              <Layers className="w-3.5 h-3.5 text-info" />
              <span>OpenMP Schedule Strategy</span>
            </label>
            <select
              value={config.scheduling_strategy}
              onChange={(e) =>
                onChangeConfig({ ...config, scheduling_strategy: e.target.value as any })
              }
              className="form-select form-select-sm bg-dark text-white border-secondary"
            >
              <option value="static">Static (#pragma omp schedule(static))</option>
              <option value="dynamic">Dynamic (#pragma omp schedule(dynamic))</option>
              <option value="guided">Guided (#pragma omp schedule(guided))</option>
            </select>
          </div>

          {/* Filter Selection */}
          <div className="col-md-4">
            <label className="form-label small text-secondary d-flex align-items-center gap-1.5 font-weight-semibold">
              <Filter className="w-3.5 h-3.5 text-warning" />
              <span>Parallel Image Filter</span>
            </label>
            <select
              value={config.filters[0] || 'grayscale'}
              onChange={(e) =>
                onChangeConfig({ ...config, filters: [e.target.value as any] })
              }
              className="form-select form-select-sm bg-dark text-white border-secondary"
            >
              <option value="grayscale">Grayscale Conversion</option>
              <option value="blur">5x5 Box Blur Filter</option>
              <option value="edge_detection">Sobel 3x3 Edge Detection</option>
              <option value="brightness">Brightness Shift</option>
              <option value="contrast">Contrast Scale</option>
            </select>
          </div>
        </div>

        {/* Start Rendering Action Button */}
        <div className="mt-4 d-flex justify-content-end">
          <button
            onClick={onStartRender}
            disabled={isRendering}
            className="btn btn-success btn-lg d-flex align-items-center gap-2 px-4 py-2 shadow font-weight-bold"
          >
            {isRendering ? (
              <>
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span>Executing C++ OpenMP Engine...</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                <span>Start C++ Parallel Rendering Benchmark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
