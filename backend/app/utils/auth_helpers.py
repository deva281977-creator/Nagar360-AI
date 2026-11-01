from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.models.user import User

def admin_required():
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            if not user or not user.is_active:
                return jsonify({'error': 'Unauthorized', 'message': 'User account inactive or invalid'}), 401
            if user.role != 'admin':
                return jsonify({'error': 'Forbidden', 'message': 'Admin privileges required'}), 403
            return fn(*args, **kwargs)
        return decorator
    return wrapper

def driver_required():
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            if not user or not user.is_active:
                return jsonify({'error': 'Unauthorized', 'message': 'User account inactive or invalid'}), 401
            if user.role not in ['driver', 'admin']:
                return jsonify({'error': 'Forbidden', 'message': 'Driver access required'}), 403
            return fn(*args, **kwargs)
        return decorator
    return wrapper

def get_current_user():
    try:
        verify_jwt_in_request(optional=True)
        user_id = get_jwt_identity()
        if user_id:
            return User.query.get(user_id)
    except Exception:
        pass
    return None
