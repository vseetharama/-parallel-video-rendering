import React, { useRef } from 'react';
import { Upload, FileVideo, CheckCircle } from 'lucide-react';
import { VideoMetadata } from '../types';

interface VideoUploaderProps {
  onVideoSelected: (file: File, metadata: VideoMetadata) => void;
  selectedVideo: VideoMetadata | null;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({ onVideoSelected, selectedVideo }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Generate metadata matching VideoMetadata interface
    const metadata: VideoMetadata = {
      video_id: `upload_${Date.now()}`,
      filename: file.name,
      duration_seconds: 12.5,
      width: 1280,
      height: 720,
      frame_rate: 30,
      total_frames: 120,
      file_size_bytes: file.size
    };

    onVideoSelected(file, metadata);
  };

  return (
    <div className="card bg-dark text-white border-secondary shadow-sm mb-4">
      <div className="card-header border-secondary d-flex justify-content-between align-items-center py-2.5">
        <div className="d-flex align-items-center gap-2">
          <FileVideo className="w-4 h-4 text-primary" />
          <h5 className="h6 mb-0 text-white font-weight-bold">Input Video Upload</h5>
        </div>
        <span className="badge bg-secondary">MP4 / AVI (Max 2 GB)</span>
      </div>

      <div className="card-body">
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border border-dashed border-secondary rounded-3 p-4 text-center cursor-pointer bg-dark bg-gradient hover-bg-secondary transition-all"
          style={{ cursor: 'pointer' }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/mkv,video/avi"
            onChange={handleFileChange}
            className="d-none"
          />

          <div className="mb-3 d-flex justify-content-center">
            <div className="p-3 bg-primary bg-opacity-10 rounded-circle text-primary border border-primary border-opacity-25">
              <Upload className="w-6 h-6" />
            </div>
          </div>

          <h6 className="text-light mb-1">Click to Upload or Drag Video File Here</h6>
          <small className="text-secondary d-block mb-3">Supports MP4 up to 2 GB</small>

          {selectedVideo ? (
            <div className="alert alert-success d-inline-flex align-items-center gap-2 mb-0 py-1.5 px-3">
              <CheckCircle className="w-4 h-4 text-success" />
              <span className="small font-weight-semibold">
                Loaded: {selectedVideo.filename} ({selectedVideo.width}x{selectedVideo.height}, {selectedVideo.total_frames} frames)
              </span>
            </div>
          ) : (
            <button className="btn btn-outline-primary btn-sm px-3">Select Sample Video</button>
          )}
        </div>
      </div>
    </div>
  );
};
