import json
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from app import db
from app.models.user import User
from app.models.master_complaint import MasterComplaint
from app.models.complaint import Complaint
from app.models.complaint_link import ComplaintLink
from app.models.community_confirmation import CommunityConfirmation
from app.models.complaint_status_history import ComplaintStatusHistory
from app.ai.nlp_classifier import recalculate_priority

master_complaints_bp = Blueprint('master_complaints', __name__)

@master_complaints_bp.route('', methods=['GET'])
def list_master_complaints():
    query = MasterComplaint.query
    
    dept_id = request.args.get('department_id')
    if dept_id:
        query = query.filter_by(department_id=int(dept_id))
        
    status = request.args.get('status')
    if status and status != 'all':
        query = query.filter_by(status=status)
        
    priority = request.args.get('priority')
    if priority and priority != 'all':
        query = query.filter_by(priority_level=priority)
        
    ward = request.args.get('ward')
    if ward and ward != 'all':
        query = query.filter(MasterComplaint.ward.ilike(f"%{ward}%"))
        
    search = request.args.get('search')
    if search:
        s = f"%{search}%"
        query = query.filter(
            db.or_(
                MasterComplaint.title.ilike(s),
                MasterComplaint.description.ilike(s),
                MasterComplaint.master_code.ilike(s),
                MasterComplaint.address.ilike(s),
                MasterComplaint.category.ilike(s)
            )
        )
        
    # Check if user wants nearby active complaints
    lat = request.args.get('lat')
    lng = request.args.get('lng')
    
    masters = query.order_by(MasterComplaint.created_at.desc()).all()
    
    # If user coordinates are provided, compute distance in meters and sort by proximity
    results = []
    from app.ai.duplicate_detector import haversine_distance_meters
    user_lat = float(lat) if lat else None
    user_lng = float(lng) if lng else None
    
    for m in masters:
        item = m.to_dict(include_linked=True)
        if user_lat is not None and user_lng is not None and m.latitude and m.longitude:
            dist = haversine_distance_meters(user_lat, user_lng, m.latitude, m.longitude)
            item['distance_meters'] = dist
        results.append(item)
        
    if user_lat is not None and user_lng is not None:
        results.sort(key=lambda x: x.get('distance_meters', 999999))
        
    return jsonify({
        'count': len(results),
        'master_complaints': results
    }), 200

@master_complaints_bp.route('/<int:master_id>', methods=['GET'])
def get_master_complaint(master_id):
    master = MasterComplaint.query.get(master_id)
    if not master:
        return jsonify({'error': 'Master Complaint not found'}), 404
        
    data = master.to_dict(include_linked=True)
    timeline = [h.to_dict() for h in master.status_history.all()]
    data['timeline'] = timeline
    confirmations = [c.to_dict() for c in master.confirmations.all()]
    data['confirmations_list'] = confirmations
    return jsonify({'master_complaint': data}), 200

@master_complaints_bp.route('/<int:master_id>/confirm', methods=['POST'])
@jwt_required()
def confirm_master(master_id):
    """
    Direct community confirmation for a master complaint.
    """
    current_user_id = int(get_jwt_identity())
    master = MasterComplaint.query.get(master_id)
    if not master:
        return jsonify({'error': 'Master Complaint not found'}), 404
        
    existing = CommunityConfirmation.query.filter_by(
        master_complaint_id=master.id,
        citizen_id=current_user_id
    ).first()
    
    if existing:
        return jsonify({'error': 'You have already confirmed this civic issue.'}), 409
        
    data = request.get_json() or {}
    conf_type = data.get('confirmation_type', 'confirm_exists')
    note = data.get('note', '')
    
    confirmation = CommunityConfirmation(
        master_complaint_id=master.id,
        citizen_id=current_user_id,
        confirmation_type=conf_type,
        note=note
    )
    db.session.add(confirmation)
    
    if conf_type == 'report_worsened':
        master.community_worsened_count += 1
    else:
        master.community_confirmations += 1
        
    # Recalculate priority
    recal = recalculate_priority(
        severity=master.priority_level,
        affected_citizens=master.unique_citizens_count,
        confirmations=master.community_confirmations,
        worsened_count=master.community_worsened_count,
        hours_unresolved=0
    )
    master.priority_score = recal['priority_score']
    master.priority_level = recal['priority_level']
    master.priority_factors = json.dumps(recal['reasons'])
    
    # Sync with all linked complaints
    for c in master.linked_complaints.all():
        c.priority_score = recal['priority_score']
        c.priority_level = recal['priority_level']
        
    db.session.commit()
    return jsonify({
        'message': 'Community confirmation recorded',
        'community_confirmations': master.community_confirmations,
        'community_worsened_count': master.community_worsened_count,
        'priority_score': master.priority_score,
        'priority_level': master.priority_level
    }), 201

@master_complaints_bp.route('/<int:master_id>/manual-link', methods=['POST'])
@jwt_required()
def manual_link_complaint(master_id):
    """
    Dept Head manually merges/links another complaint to this Master Complaint.
    """
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    if not user or user.role not in ['dept_head', 'admin']:
        return jsonify({'error': 'Unauthorized'}), 403
        
    master = MasterComplaint.query.get(master_id)
    if not master:
        return jsonify({'error': 'Master Complaint not found'}), 404
        
    data = request.get_json() or {}
    complaint_id = data.get('complaint_id')
    complaint = Complaint.query.get(complaint_id)
    if not complaint:
        return jsonify({'error': 'Target complaint not found'}), 404
        
    # Link
    complaint.master_complaint_id = master.id
    complaint.is_duplicate = True
    complaint.status = master.status
    complaint.assigned_officer_id = master.assigned_officer_id
    
    master.total_reports_count += 1
    master.unique_citizens_count += 1
    
    link = ComplaintLink(
        master_id=master.id,
        complaint_id=complaint.id,
        similarity_score=0.90,
        distance_meters=0.0,
        link_type='manual'
    )
    db.session.add(link)
    
    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        master_complaint_id=master.id,
        previous_status=complaint.status,
        new_status=master.status,
        changed_by_id=current_user_id,
        notes=f"Manually consolidated into Master #{master.master_code} by Dept Head {user.name}."
    )
    db.session.add(history)
    
    db.session.commit()
    return jsonify({'message': 'Complaint successfully consolidated into Master Complaint'}), 200
