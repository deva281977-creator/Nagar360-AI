from flask import Flask, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from app.config import Config

db = SQLAlchemy()
jwt = JWTManager()

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Initialize extensions
    CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)
    db.init_app(app)
    jwt.init_app(app)

    # JWT Error handlers
    @jwt.unauthorized_loader
    def unauthorized_callback(callback):
        return jsonify({
            'error': 'Unauthorized',
            'message': 'Missing or invalid authentication token'
        }), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(callback):
        return jsonify({
            'error': 'Invalid Token',
            'message': 'Signature verification failed or malformed token'
        }), 401

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({
            'error': 'Token Expired',
            'message': 'Session expired, please log in again'
        }), 401

    # Health check
    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy',
            'app': 'Nagar360 - AI-Powered Smart Civic Complaint Management System',
            'version': '1.0.0'
        }), 200

    # Register all blueprints
    from app.routes.auth import auth_bp
    from app.routes.departments import departments_bp
    from app.routes.complaints import complaints_bp
    from app.routes.master_complaints import master_complaints_bp
    from app.routes.officers import officers_bp
    from app.routes.analytics import analytics_bp
    from app.routes.notifications import notifications_bp
    from app.routes.ai_routes import ai_bp
    from app.routes.uploads import uploads_bp
    from app.routes.geo import geo_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(departments_bp, url_prefix='/api/departments')
    app.register_blueprint(complaints_bp, url_prefix='/api/complaints')
    app.register_blueprint(master_complaints_bp, url_prefix='/api/master-complaints')
    app.register_blueprint(officers_bp, url_prefix='/api/officers')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
    app.register_blueprint(notifications_bp, url_prefix='/api/notifications')
    app.register_blueprint(ai_bp, url_prefix='/api/ai')
    app.register_blueprint(uploads_bp)
    app.register_blueprint(geo_bp, url_prefix='/api/geo')

    return app
