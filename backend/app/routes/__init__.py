from app.routes.auth import auth_bp
from app.routes.departments import departments_bp
from app.routes.complaints import complaints_bp
from app.routes.master_complaints import master_complaints_bp
from app.routes.officers import officers_bp
from app.routes.analytics import analytics_bp
from app.routes.notifications import notifications_bp
from app.routes.ai_routes import ai_bp
from app.routes.uploads import uploads_bp

__all__ = [
    'auth_bp',
    'departments_bp',
    'complaints_bp',
    'master_complaints_bp',
    'officers_bp',
    'analytics_bp',
    'notifications_bp',
    'ai_bp',
    'uploads_bp'
]
