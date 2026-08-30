import os
import sys
from flask import Flask, jsonify
from flask_cors import CORS

# Add backend dir to sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from routes.video_routes import video_bp
from routes.rendering_routes import rendering_bp
from routes.result_routes import result_bp
from services.mongo_service import mongo_service

def create_app():
    app = Flask(__name__)
    CORS(app)

    # Register API Blueprints
    app.register_blueprint(video_bp, url_prefix='/api/videos')
    app.register_blueprint(rendering_bp, url_prefix='/api/rendering')
    app.register_blueprint(result_bp, url_prefix='/api/results')

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'ok',
            'engine': 'C++17 OpenMP Parallel Renderer',
            'mongodb': {
                'connected': mongo_service.is_connected(),
                'status': 'connected' if mongo_service.is_connected() else 'disconnected (using in-memory persistence)'
            }
        }), 200

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(host='0.0.0.0', port=5000, debug=True)
