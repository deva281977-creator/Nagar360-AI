from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models.department import Department
from app.models.complaint import Complaint
from app.models.user import User

departments_bp = Blueprint('departments', __name__)

@departments_bp.route('', methods=['GET'])
def list_departments():
    include_stats = request.args.get('stats', 'true').lower() == 'true'
    depts = Department.query.order_by(Department.id.asc()).all()
    return jsonify({
        'departments': [d.to_dict(include_stats=include_stats) for d in depts]
    }), 200

@departments_bp.route('/<int:dept_id>', methods=['GET'])
def get_department(dept_id):
    dept = Department.query.get(dept_id)
    if not dept:
        return jsonify({'error': 'Department not found'}), 404
        
    data = dept.to_dict(include_stats=True)
    officers = [o.to_dict() for o in dept.officers.all()]
    data['officers'] = officers
    return jsonify({'department': data}), 200

@departments_bp.route('/<int:dept_id>', methods=['PUT', 'PATCH'])
@jwt_required()
def update_department(dept_id):
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    if not user or user.role not in ['admin', 'dept_head']:
        return jsonify({'error': 'Unauthorized. Admin or Dept Head privileges required.'}), 403
        
    dept = Department.query.get(dept_id)
    if not dept:
        return jsonify({'error': 'Department not found'}), 404
        
    data = request.get_json() or {}
    if 'sla_hours' in data:
        dept.sla_hours = int(data['sla_hours'])
    if 'description' in data:
        dept.description = data['description']
    if 'contact_email' in data:
        dept.contact_email = data['contact_email']
    if 'contact_phone' in data:
        dept.contact_phone = data['contact_phone']
        
    db.session.commit()
    return jsonify({
        'message': 'Department updated successfully',
        'department': dept.to_dict(include_stats=True)
    }), 200
