from flask import Blueprint, request, jsonify
from services.video_service import VideoService

video_bp = Blueprint('video', __name__)

@video_bp.route('/upload', methods=['POST'])
def upload_video():
    if 'file' not in request.files:
        return jsonify({'error': 'No video file provided'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'Empty filename'}), 400
        
    try:
        video_info = VideoService.save_uploaded_video(file)
        return jsonify({
            'message': 'Video uploaded successfully',
            'video': video_info
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
