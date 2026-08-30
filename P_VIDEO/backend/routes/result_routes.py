from flask import Blueprint, jsonify, Response
from services.mongo_service import mongo_service
from services.report_service import ReportService
from routes.rendering_routes import active_tasks

result_bp = Blueprint('result', __name__)

@result_bp.route('/<task_id>', methods=['GET'])
def get_task_result(task_id):
    task = active_tasks.get(task_id)
    if task:
        return jsonify(task), 200
    return jsonify({'error': 'Result not found'}), 404

@result_bp.route('/history', methods=['GET'])
def get_history():
    history = mongo_service.get_rendering_history()
    if not history:
        history = list(active_tasks.values())
    return jsonify({
        'history': history,
        'mongo_status': {
            'connected': mongo_service.is_connected(),
            'database': 'parallel_video_rendering' if mongo_service.is_connected() else None
        }
    }), 200

@result_bp.route('/report/csv', methods=['GET'])
def download_csv_report():
    history = mongo_service.get_rendering_history()
    if not history:
        history = list(active_tasks.values())
    
    csv_content = ReportService.generate_csv_report(history)
    return Response(
        csv_content,
        mimetype="text/csv",
        headers={"Content-disposition": "attachment; filename=openmp_performance_report.csv"}
    )
