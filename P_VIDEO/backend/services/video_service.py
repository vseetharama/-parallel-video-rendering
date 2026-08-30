import os
import uuid
import time
from typing import Dict, Any

class VideoService:
    @staticmethod
    def save_uploaded_video(file) -> Dict[str, Any]:
        upload_dir = os.path.join(os.path.dirname(__file__), "../../uploads")
        os.makedirs(upload_dir, exist_ok=True)
        
        filename = f"{uuid.uuid4().hex[:8]}_{file.filename}"
        filepath = os.path.join(upload_dir, filename)
        file.save(filepath)

        return {
            "video_id": uuid.uuid4().hex[:12],
            "filename": file.filename,
            "filepath": filepath,
            "file_size": os.path.getsize(filepath),
            "uploaded_at": time.time()
        }

class ReportService:
    @staticmethod
    def generate_csv_report(history_data: list) -> str:
        lines = [
            "Task ID,Timestamp,Threads,Scheduling Strategy,Filter,Sequential Time (ms),Parallel Time (ms),Speedup,Efficiency (%),FPS"
        ]
        for item in history_data:
            lines.append(f"{item.get('task_id', 'N/A')},{item.get('timestamp', '')},{item.get('threads', 4)},{item.get('schedule', 'static')},{item.get('filter', 'grayscale')},{item.get('sequential_time_ms', 0)},{item.get('parallel_time_ms', 0)},{item.get('speedup', 1.0)},{item.get('parallel_efficiency', 100)},{item.get('fps', 30)}")
        return "\n".join(lines)
