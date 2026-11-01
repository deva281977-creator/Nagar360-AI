from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.officer import Officer
from app.models.user import User

officers_bp = Blueprint('officers', __name__)

@officers_bp.route('', methods=['GET'])
def list_officers():
    dept_id = request.args.get('department_id')
    available_only = request.args.get('available_only', 'false').lower() == 'true'
    
    query = Officer.query
    if dept_id:
        query = query.filter_by(department_id=int(dept_id))
    if available_only:
        query = query.filter_by(is_available=True)
        
    officers = query.all()
    return jsonify({
        'count': len(officers),
        'officers': [o.to_dict() for o in officers]
    }), 200

@officers_bp.route('/<int:officer_id>', methods=['GET'])
def get_officer(officer_id):
    officer = Officer.query.get(officer_id)
    if not officer:
        return jsonify({'error': 'Officer not found'}), 404
        
    data = officer.to_dict()
    assigned = [c.to_dict(compact=True) for c in officer.assigned_complaints.all()]
    data['assigned_complaints'] = assigned
    return jsonify({'officer': data}), 200

@officers_bp.route('/<int:officer_id>/availability', methods=['PATCH'])
@jwt_required()
def toggle_availability(officer_id):
    current_user_id = int(get_jwt_identity())
    officer = Officer.query.get(officer_id)
    if not officer:
        return jsonify({'error': 'Officer not found'}), 404
        
    data = request.get_json() or {}
    if 'is_available' in data:
        officer.is_available = bool(data['is_available'])
        db.session.commit()
        
    return jsonify({
        'message': 'Availability updated',
        'is_available': officer.is_available
    }), 200
