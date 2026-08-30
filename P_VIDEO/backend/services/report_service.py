import csv
import io
from datetime import datetime

class ReportService:
    @staticmethod
    def generate_csv_report(history):
        """Generate a CSV report from rendering history."""
        output = io.StringIO()
        
        # Define CSV headers based on the data structure
        fieldnames = [
            'task_id',
            'threads',
            'schedule',
            'filter',
            'total_frames',
            'execution_time_ms',
            'speedup',
            'parallel_efficiency',
            'fps',
            'timestamp'
        ]
        
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        
        # Write each task result as a row
        for task in history:
            writer.writerow({
                'task_id': task.get('task_id', ''),
                'threads': task.get('threads', ''),
                'schedule': task.get('schedule', ''),
                'filter': task.get('filter', ''),
                'total_frames': task.get('total_frames', ''),
                'execution_time_ms': task.get('execution_time_ms', ''),
                'speedup': task.get('speedup', ''),
                'parallel_efficiency': task.get('parallel_efficiency', ''),
                'fps': task.get('fps', ''),
                'timestamp': task.get('timestamp', '')
            })
        
        return output.getvalue()
