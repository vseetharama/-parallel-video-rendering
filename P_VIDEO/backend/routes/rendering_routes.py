from flask import Blueprint, request, jsonify
import uuid
import time
from services.cpp_engine_service import CPPEngineService
from services.mongo_service import mongo_service

rendering_bp = Blueprint('rendering', __name__)

# In-memory task progress store
active_tasks = {}

@rendering_bp.route('/start', methods=['POST'])
def start_rendering():
    data = request.get_json() or {}
    task_id = f"task_{uuid.uuid4().hex[:8]}"
    
    threads = int(data.get('threads', 4))
    schedule = data.get('schedule', 'static')
    filter_type = data.get('filter', 'grayscale')
    frames = int(data.get('frames', 120))

    active_tasks[task_id] = {
        'task_id': task_id,
        'status': 'processing',
        'progress': 10,
        'threads': threads,
        'schedule': schedule,
        'filter': filter_type,
        'frames': frames,
        'start_time': time.time()
    }

    # Execute C++ OpenMP benchmark engine service
    result = CPPEngineService.run_benchmark(threads, schedule, filter_type, frames)
    
    sequential_time = round(result['execution_time_ms'] * result['speedup'], 2)
    parallel_time = result['execution_time_ms']

    response_data = {
        'task_id': task_id,
        'status': 'completed',
        'progress': 100,
        'threads': threads,
        'schedule': schedule,
        'filter': filter_type,
        'total_frames': frames,
        'sequential_time_ms': sequential_time,
        'parallel_time_ms': parallel_time,
        'speedup': result['speedup'],
        'parallel_efficiency': result['parallel_efficiency'],
        'fps': result['fps'],
        'timestamp': time.strftime('%b %d, %Y, %I:%M:%S %p')
    }

    active_tasks[task_id] = response_data

    # Persist in MongoDB Atlas if configured
    mongo_service.save_rendering_result(response_data)

    return jsonify(response_data), 200

@rendering_bp.route('/<task_id>/progress', methods=['GET'])
def get_progress(task_id):
    task = active_tasks.get(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    return jsonify({'task_id': task_id, 'progress': task.get('progress', 100), 'status': task.get('status', 'completed')}), 200
