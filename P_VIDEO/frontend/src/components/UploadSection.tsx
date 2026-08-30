import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, Film, CheckCircle2, AlertCircle, FileVideo, Play, Sparkles } from 'lucide-react';
import { VideoMetadata, SampleVideoOption } from '../types';

interface UploadSectionProps {
  onVideoSelected: (metadata: VideoMetadata) => void;
  selectedVideo: VideoMetadata | null;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  onVideoSelected,
  selectedVideo,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [samples, setSamples] = useState<SampleVideoOption[]>([]);
  const [loadingSamples, setLoadingSamples] = useState(false);

  useEffect(() => {
    fetchSamples();
  }, []);

  const fetchSamples = async () => {
    setLoadingSamples(true);
    try {
      const res = await fetch('/api/videos/samples');
      const text = await res.text();
      const data = JSON.parse(text);
      if (data.status === 'success' && data.samples) {
        setSamples(data.samples);
      }
    } catch (err) {
      console.error('Failed to fetch sample videos:', err);
    } finally {
      setLoadingSamples(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setErrorMsg(null);

    // Validation 1: Format check
    const allowedExtensions = ['.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v'];
    const fileNameLower = file.name.toLowerCase();
    const extMatch = allowedExtensions.some((ext) => fileNameLower.endsWith(ext));

    if (!extMatch) {
      setErrorMsg('Unsupported video format. Please upload MP4, MOV, WEBM, MKV, AVI, or M4V.');
      return;
    }

    // Validation 2: Size check 2000 MB (2 GB) limit
    if (file.size > 2000 * 1024 * 1024) {
      setErrorMsg('File size exceeds maximum allowed size of 2 GB (2000 MB). Please select a smaller file or use one of the benchmark samples.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/videos/upload', {
        method: 'POST',
        body: formData,
      });

      const responseText = await res.text();
      let data: any = null;

      try {
        if (responseText && responseText.trim()) {
          data = JSON.parse(responseText);
        }
      } catch (jsonErr) {
        const isHtml = responseText && (responseText.trim().startsWith('<') || responseText.includes('<!DOCTYPE') || responseText.includes('<html'));
        if (res.status === 413 || isHtml || responseText.includes('Payload Too Large')) {
          throw new Error('Upload size limit exceeded by network proxy. In container sandboxes, large file uploads over HTTP can be limited by proxy buffers. Please select a smaller video clip (under 20 MB) or choose one of the high-res benchmark samples below.');
        }
        if (responseText && !isHtml) {
          throw new Error(responseText);
        }
        throw new Error(`Upload server connection error (${res.status}). Please try a smaller video clip or choose one of the benchmark samples below.`);
      }

      if (!res.ok || (data && data.status === 'error')) {
        setErrorMsg(data?.error || `Video upload failed with status ${res.status}`);
        return;
      }

      if (!data || !data.video_id) {
        setErrorMsg('Invalid upload response received from server.');
        return;
      }

      onVideoSelected({
        video_id: data.video_id,
        filename: data.filename,
        duration_seconds: data.duration_seconds,
        width: data.width,
        height: data.height,
        frame_rate: data.frame_rate,
        total_frames: data.total_frames,
        file_size_bytes: data.file_size_bytes,
        url: data.url,
        is_sample: false,
      });
    } catch (err: any) {
      let msg = err?.message || 'Error uploading video';
      if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed')) {
        msg = 'Upload network connection interrupted. If you are uploading a very large video file, network proxy limits may restrict the upload payload size. Try selecting a smaller video clip or choose one of the benchmark sample videos.';
      }
      setErrorMsg(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleSelectSample = (sample: SampleVideoOption) => {
    setErrorMsg(null);
    if (sample.metadata) {
      onVideoSelected(sample.metadata);
    } else {
      onVideoSelected({
        video_id: sample.id,
        filename: sample.filename,
        duration_seconds: sample.duration,
        width: parseInt(sample.resolution.split('x')[0], 10),
        height: parseInt(sample.resolution.split('x')[1], 10),
        frame_rate: sample.fps,
        total_frames: sample.total_frames,
        url: `/uploads/${sample.filename}`,
        is_sample: true,
      });
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
            <Film className="w-5 h-5 text-indigo-400" />
            <span>1. Select or Upload Video Source</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload an MP4 file (up to 2 GB) or choose a high-resolution benchmark sample video to test frame parallelization.
          </p>
        </div>
        <AnimatePresence>
          {selectedVideo && (
            <motion.span
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-medium shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Video Ready</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Error alert */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-rose-500/10 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-xl flex items-start space-x-3 text-sm animate-shake"
          >
            <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-200">Validation Error</p>
              <p className="text-xs text-rose-300 mt-0.5">{errorMsg}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Drag & Drop Upload Zone */}
      <motion.div
        whileHover={{ scale: 1.005 }}
        whileTap={{ scale: 0.995 }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileUpload(e.dataTransfer.files[0]);
          }
        }}
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 cursor-pointer ${
          dragActive
            ? 'border-indigo-500 bg-indigo-500/15 scale-[0.99] shadow-lg shadow-indigo-500/10 animate-borderPulse'
            : 'border-slate-700/80 bg-slate-800/40 hover:border-indigo-500/50 hover:bg-slate-800/60'
        }`}
      >
        <input
          type="file"
          id="video-file-input"
          accept=".mp4,.mov,.webm,.mkv,.avi,.m4v"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileUpload(e.target.files[0]);
            }
          }}
        />
        <label htmlFor="video-file-input" className="cursor-pointer block space-y-3">
          <motion.div
            animate={uploading ? { scale: [1, 1.1, 1] } : { scale: 1 }}
            transition={uploading ? { repeat: Infinity, duration: 1 } : {}}
            className="mx-auto w-14 h-14 bg-indigo-600/20 border border-indigo-500/30 rounded-2xl flex items-center justify-center text-indigo-400 shadow-sm"
          >
            {uploading ? (
              <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Upload className="w-7 h-7" />
            )}
          </motion.div>
          <div>
            <p className="text-sm font-semibold text-slate-200">
              {uploading ? 'Transmitting video file...' : 'Click to upload video or drag & drop file here'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Supported formats: MP4, MOV, WEBM, MKV, AVI • Maximum file size: 2 GB
            </p>
          </div>
        </label>
      </motion.div>

      {/* Preset Benchmark Sample Videos */}
      <div>
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Or Choose Educational Benchmark Sample Videos</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {samples.map((sample, idx) => {
            const isSelected = selectedVideo?.video_id === sample.id;
            return (
              <motion.button
                key={sample.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.08 }}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelectSample(sample)}
                className={`text-left p-3.5 rounded-xl border transition-all relative group cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-500/15 shadow-md shadow-indigo-500/10'
                    : 'border-slate-800 bg-slate-800/50 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="text-xs font-medium text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
                    {sample.category}
                  </span>
                  <Play className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-400 transition-colors" />
                </div>
                <h4 className="font-semibold text-sm text-slate-200 mt-2">{sample.title}</h4>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{sample.description}</p>
                <div className="mt-3 pt-2 border-t border-slate-700/50 flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>{sample.resolution}</span>
                  <span>{sample.duration}s ({sample.total_frames} frames)</span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Selected Video Details Card */}
      <AnimatePresence>
        {selectedVideo && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="bg-slate-800/80 border border-indigo-500/30 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg shadow-indigo-500/5"
          >
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-indigo-600/20 rounded-xl text-indigo-400 border border-indigo-500/30">
                <FileVideo className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-100">{selectedVideo.filename}</h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  ID: {selectedVideo.video_id}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full md:w-auto text-center font-mono text-xs">
              <div className="bg-slate-900/80 px-3 py-2 rounded-lg border border-slate-700/60 transition-transform hover:scale-105">
                <div className="text-[10px] text-slate-400 font-sans uppercase">Resolution</div>
                <div className="font-bold text-slate-200 mt-0.5">
                  {selectedVideo.width}x{selectedVideo.height}
                </div>
              </div>
              <div className="bg-slate-900/80 px-3 py-2 rounded-lg border border-slate-700/60 transition-transform hover:scale-105">
                <div className="text-[10px] text-slate-400 font-sans uppercase">Duration</div>
                <div className="font-bold text-slate-200 mt-0.5">{selectedVideo.duration_seconds}s</div>
              </div>
              <div className="bg-slate-900/80 px-3 py-2 rounded-lg border border-slate-700/60 transition-transform hover:scale-105">
                <div className="text-[10px] text-slate-400 font-sans uppercase">Frame Rate</div>
                <div className="font-bold text-slate-200 mt-0.5">{selectedVideo.frame_rate} FPS</div>
              </div>
              <div className="bg-slate-900/80 px-3 py-2 rounded-lg border border-slate-700/60 transition-transform hover:scale-105 border-indigo-500/30 bg-indigo-500/10">
                <div className="text-[10px] text-indigo-400 font-sans uppercase">Total Frames</div>
                <div className="font-bold text-indigo-300 mt-0.5">{selectedVideo.total_frames}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
