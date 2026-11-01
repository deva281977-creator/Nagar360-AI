import json
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from app import db
from app.models.user import User
from app.models.department import Department
from app.models.officer import Officer
from app.models.master_complaint import MasterComplaint
from app.models.complaint import Complaint
from app.models.complaint_link import ComplaintLink
from app.models.community_confirmation import CommunityConfirmation
from app.models.complaint_status_history import ComplaintStatusHistory
from app.models.resolution_evidence import ResolutionEvidence
from app.models.officer_assignment import OfficerAssignment
from app.models.notification import Notification
from app.models.feedback import Feedback

from app.ai.nlp_classifier import classify_complaint, recalculate_priority
from app.ai.duplicate_detector import evaluate_duplicate, haversine_distance_meters
from app.ai.officer_router import suggest_best_officer

complaints_bp = Blueprint('complaints', __name__)

def generate_complaint_code():
    count = Complaint.query.count() + 1001
    return f"NG-2026-{count}"

def generate_master_code():
    count = MasterComplaint.query.count() + 101
    return f"MC-2026-{count}"

@complaints_bp.route('/analyze', methods=['POST'])
def analyze_complaint_preview():
    """
    Live AI analysis endpoint: takes complaint title, description, coordinates,
    returns predicted department, category, severity, priority score,
    suggested officer, and scans for nearby duplicate master complaints!
    """
    data = request.get_json() or {}
    title = data.get('title', '')
    description = data.get('description', '')
    lat = data.get('latitude')
    lng = data.get('longitude')
    location_accuracy = data.get('location_accuracy')

    # Validate coordinates
    if lat is not None and lng is not None:
        try:
            lat = float(lat)
            lng = float(lng)
            if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
                return jsonify({'error': 'Coordinates out of valid geographical bounds (-90 to +90, -180 to +180)'}), 400
        except (ValueError, TypeError):
            return jsonify({'error': 'Latitude and longitude must be valid floating-point numbers'}), 400
    
    if location_accuracy is not None:
        try:
            location_accuracy = float(location_accuracy)
        except (ValueError, TypeError):
            location_accuracy = None
    
    if not title and not description:
        return jsonify({'error': 'Title or description required'}), 400
        
    # 1. NLP Classification
    analysis = classify_complaint(title, description)
    dept_code = analysis['dept_code']
    dept = Department.query.filter_by(code=dept_code).first()
    dept_id = dept.id if dept else 1
    
    # 2. Check for potential duplicate Master Complaints nearby (< 600m)
    active_masters = MasterComplaint.query.filter(
        MasterComplaint.department_id == dept_id,
        MasterComplaint.status.notin_(['resolved'])
    ).all()
    
    duplicate_candidates = []
    new_comp_dict = {
        'title': title,
        'description': description,
        'department_id': dept_id,
        'category': analysis['category'],
        'latitude': lat,
        'longitude': lng
    }
    
    for m in active_masters:
        eval_result = evaluate_duplicate(new_comp_dict, m)
        if eval_result['is_candidate'] or eval_result['is_duplicate']:
            duplicate_candidates.append({
                'master_id': m.id,
                'master_code': m.master_code,
                'title': m.title,
                'status': m.status,
                'address': m.address,
                'distance_meters': eval_result['distance_meters'],
                'composite_score': eval_result['composite_score'],
                'text_similarity': eval_result['text_similarity'],
                'is_auto_duplicate': eval_result['is_duplicate'],
                'reason': eval_result['reason']
            })
            
    duplicate_candidates.sort(key=lambda x: x['composite_score'], reverse=True)
    
    # 3. Suggest officer
    officers = Officer.query.all()
    suggested_officer, officer_reason = suggest_best_officer(officers, dept_id, ward=data.get('ward'))
    
    officer_info = None
    if suggested_officer:
        officer_info = {
            'id': suggested_officer.id,
            'name': suggested_officer.user.name if suggested_officer.user else 'Officer',
            'designation': suggested_officer.designation,
            'rating': suggested_officer.rating,
            'active_cases': suggested_officer.active_cases_count,
            'reason': officer_reason
        }
        
    return jsonify({
        'analysis': {
            'department_id': dept_id,
            'department_code': dept_code,
            'department_name': dept.name if dept else analysis['department_name'],
            'department_name_ta': dept.name_ta if dept else '',
            'category': analysis['category'],
            'severity': analysis['severity'],
            'priority_level': analysis['priority_level'],
            'priority_score': analysis['priority_score'],
            'priority_reasons': analysis['priority_reasons'],
            'confidence': analysis['confidence'],
            'suggested_officer': officer_info,
            'duplicate_candidates': duplicate_candidates,
            'has_duplicate_candidate': len(duplicate_candidates) > 0
        }
    }), 200

@complaints_bp.route('', methods=['POST'])
@jwt_required()
def submit_complaint():
    """
    Submits a new civic complaint. Runs AI classification, evaluates duplicates,
    either links to an active Master Complaint or creates a new Master Complaint,
    assigns responsible officer, creates status history, and notifies users.
    """
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
        
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    
    if not title or not description:
        return jsonify({'error': 'Title and description are required'}), 400
        
    lat = data.get('latitude')
    lng = data.get('longitude')
    location_accuracy = data.get('location_accuracy')

    # Validate coordinates
    if lat is not None and lng is not None:
        try:
            lat = float(lat)
            lng = float(lng)
            if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
                return jsonify({'error': 'Coordinates out of valid geographical bounds (-90 to +90, -180 to +180)'}), 400
        except (ValueError, TypeError):
            return jsonify({'error': 'Latitude and longitude must be valid floating-point numbers'}), 400
    
    if location_accuracy is not None:
        try:
            location_accuracy = float(location_accuracy)
        except (ValueError, TypeError):
            location_accuracy = None
    address = data.get('address') or 'Tamil Nadu, India'
    landmark = data.get('landmark', '')
    ward = data.get('ward') or user.ward or 'Ward 117'
    city = data.get('city') or user.city or 'Chennai'
    image_url = data.get('image_url')
    audio_url = data.get('audio_url')
    original_description = data.get('original_description') or description
    ai_generated_description = data.get('ai_generated_description')
    voice_transcript = data.get('voice_transcript')
    reporting_mode = data.get('reporting_mode', 'text')
    ai_vision_provider = data.get('ai_vision_provider')
    
    # 1. AI Analysis
    ai_result = classify_complaint(title, description)
    dept_id = data.get('department_id')
    if not dept_id:
        dept = Department.query.filter_by(code=ai_result['dept_code']).first()
        dept_id = dept.id if dept else 1
    else:
        dept_id = int(dept_id)
        
    category = data.get('category') or ai_result['category']
    severity = data.get('severity') or ai_result['severity']
    
    # 2. Duplicate Detection against active Master Complaints
    active_masters = MasterComplaint.query.filter(
        MasterComplaint.department_id == dept_id,
        MasterComplaint.status.notin_(['resolved'])
    ).all()
    
    comp_dict = {
        'title': title,
        'description': description,
        'department_id': dept_id,
        'category': category,
        'latitude': lat,
        'longitude': lng
    }
    
    matched_master = None
    best_eval = None
    
    # If user explicitly confirmed linking to a candidate master
    force_master_id = data.get('link_to_master_id')
    if force_master_id:
        matched_master = MasterComplaint.query.get(force_master_id)
        if matched_master:
            best_eval = evaluate_duplicate(comp_dict, matched_master)
    else:
        for m in active_masters:
            eval_res = evaluate_duplicate(comp_dict, m)
            if eval_res['is_duplicate']:
                if not matched_master or eval_res['composite_score'] > best_eval['composite_score']:
                    matched_master = m
                    best_eval = eval_res
                    
    is_duplicate = matched_master is not None
    complaint_code = generate_complaint_code()
    
    if is_duplicate:
        # Case A: Duplicate linked to existing Master Complaint!
        master_id = matched_master.id
        assigned_officer_id = matched_master.assigned_officer_id
        
        # Increase counts on Master Complaint
        matched_master.total_reports_count += 1
        
        # Check if this citizen has already submitted a report for this master
        prior_report_by_citizen = Complaint.query.filter_by(
            master_complaint_id=master_id,
            citizen_id=current_user_id
        ).first()
        if not prior_report_by_citizen:
            matched_master.unique_citizens_count += 1
            
        # Dynamically recalculate master priority
        recal = recalculate_priority(
            severity=matched_master.priority_level,
            affected_citizens=matched_master.unique_citizens_count,
            confirmations=matched_master.community_confirmations,
            worsened_count=matched_master.community_worsened_count,
            hours_unresolved=0
        )
        matched_master.priority_score = recal['priority_score']
        matched_master.priority_level = recal['priority_level']
        matched_master.priority_factors = json.dumps(recal['reasons'])
        
        complaint = Complaint(
            complaint_code=complaint_code,
            citizen_id=current_user_id,
            master_complaint_id=master_id,
            department_id=dept_id,
            category=category,
            title=title,
            description=description,
            severity=severity,
            priority_level=recal['priority_level'],
            priority_score=recal['priority_score'],
            priority_reasons=json.dumps(recal['reasons']),
            status=matched_master.status,
            assigned_officer_id=assigned_officer_id,
            latitude=lat,
            longitude=lng,
            address=address,
            landmark=landmark,
            ward=ward,
            city=city,
            location_accuracy=location_accuracy,
            image_url=image_url,
            audio_url=audio_url,
            original_description=original_description,
            ai_generated_description=ai_generated_description,
            voice_transcript=voice_transcript,
            reporting_mode=reporting_mode,
            ai_vision_provider=ai_vision_provider,
            is_duplicate=True,
            duplicate_match_score=best_eval['composite_score'] if best_eval else 0.85,
            ai_confidence=ai_result['confidence'],
            ai_suggested_dept=ai_result['department_name'],
            ai_suggested_category=ai_result['category'],
            ai_explanation=f"Consolidated into Master #{matched_master.master_code}. {best_eval['reason'] if best_eval else ''}"
        )
        db.session.add(complaint)
        db.session.flush()
        
        # Link record
        link = ComplaintLink(
            master_id=master_id,
            complaint_id=complaint.id,
            similarity_score=best_eval['text_similarity'] if best_eval else 0.80,
            distance_meters=best_eval['distance_meters'] if best_eval else 50.0,
            link_type='auto' if not force_master_id else 'user_confirmed'
        )
        db.session.add(link)
        
        # Status history
        history = ComplaintStatusHistory(
            complaint_id=complaint.id,
            master_complaint_id=master_id,
            previous_status=None,
            new_status=matched_master.status,
            changed_by_id=None,
            notes=f"Linked to existing Master Complaint #{matched_master.master_code}. Status synced to {matched_master.status}."
        )
        db.session.add(history)
        
        # Citizen Notification
        notif = Notification(
            user_id=current_user_id,
            title=f"Report Consolidated: {complaint_code}",
            message=f"Your complaint was matched with Master Issue #{matched_master.master_code} reported by neighboring residents. It is actively prioritized with an assigned officer.",
            type='duplicate_linked',
            complaint_id=complaint.id,
            master_complaint_id=master_id
        )
        db.session.add(notif)
        
    else:
        # Case B: New Distinct Master Complaint!
        master_code = generate_master_code()
        
        # Officer selection
        officers = Officer.query.all()
        suggested_officer, officer_reason = suggest_best_officer(officers, dept_id, ward=ward, city=city)
        assigned_officer_id = suggested_officer.id if suggested_officer else None
        
        # Create Master Complaint
        master = MasterComplaint(
            master_code=master_code,
            title=title,
            description=description,
            department_id=dept_id,
            category=category,
            priority_level=ai_result['priority_level'],
            priority_score=ai_result['priority_score'],
            priority_factors=json.dumps(ai_result['priority_reasons']),
            status='assigned' if assigned_officer_id else 'submitted',
            assigned_officer_id=assigned_officer_id,
            latitude=lat,
            longitude=lng,
            address=address,
            landmark=landmark,
            ward=ward,
            city=city,
            total_reports_count=1,
            unique_citizens_count=1,
            community_confirmations=0
        )
        db.session.add(master)
        db.session.flush()
        
        # Create Citizen Complaint
        complaint = Complaint(
            complaint_code=complaint_code,
            citizen_id=current_user_id,
            master_complaint_id=master.id,
            department_id=dept_id,
            category=category,
            title=title,
            description=description,
            severity=severity,
            priority_level=ai_result['priority_level'],
            priority_score=ai_result['priority_score'],
            priority_reasons=json.dumps(ai_result['priority_reasons']),
            status=master.status,
            assigned_officer_id=assigned_officer_id,
            latitude=lat,
            longitude=lng,
            address=address,
            landmark=landmark,
            ward=ward,
            city=city,
            location_accuracy=location_accuracy,
            image_url=image_url,
            audio_url=audio_url,
            original_description=original_description,
            ai_generated_description=ai_generated_description,
            voice_transcript=voice_transcript,
            reporting_mode=reporting_mode,
            ai_vision_provider=ai_vision_provider,
            is_duplicate=False,
            ai_confidence=ai_result['confidence'],
            ai_suggested_dept=ai_result['department_name'],
            ai_suggested_category=ai_result['category'],
            ai_suggested_officer_id=assigned_officer_id,
            ai_explanation=officer_reason
        )
        db.session.add(complaint)
        db.session.flush()
        
        # Complaint link record
        link = ComplaintLink(
            master_id=master.id,
            complaint_id=complaint.id,
            similarity_score=1.0,
            distance_meters=0.0,
            link_type='primary'
        )
        db.session.add(link)
        
        # Officer workload update & assignment log
        if suggested_officer:
            suggested_officer.active_cases_count += 1
            assignment = OfficerAssignment(
                master_complaint_id=master.id,
                officer_id=suggested_officer.id,
                assigned_by_id=None,
                status='pending'
            )
            db.session.add(assignment)
            
            # Notify officer
            officer_notif = Notification(
                user_id=suggested_officer.user_id,
                title=f"New Assignment: {master.master_code}",
                message=f"You have been assigned to civic complaint: {title} ({ward}). Priority: {master.priority_level.upper()}.",
                type='assignment',
                master_complaint_id=master.id
            )
            db.session.add(officer_notif)
            
        # Initial status history
        history = ComplaintStatusHistory(
            complaint_id=complaint.id,
            master_complaint_id=master.id,
            previous_status=None,
            new_status=master.status,
            changed_by_id=current_user_id,
            notes=f"Complaint registered. AI Auto-routing completed. Assigned to {suggested_officer.user.name if suggested_officer else 'Municipal Pool'}."
        )
        db.session.add(history)
        
        # Citizen Notification
        citizen_notif = Notification(
            user_id=current_user_id,
            title=f"Complaint Registered: {complaint_code}",
            message=f"Your complaint #{complaint_code} was successfully received and assigned. You can track live milestones in Nagar360.",
            type='status_change',
            complaint_id=complaint.id,
            master_complaint_id=master.id
        )
        db.session.add(citizen_notif)
        
    db.session.commit()
    
    return jsonify({
        'message': 'Complaint processed successfully',
        'complaint': complaint.to_dict(),
        'is_duplicate': is_duplicate,
        'master_code': complaint.master_complaint.master_code if complaint.master_complaint else None,
        'master_id': complaint.master_complaint_id
    }), 201

@complaints_bp.route('', methods=['GET'])
@complaints_bp.route('/my', methods=['GET'])
def list_complaints():
    query = Complaint.query
    
    # Filter by user/role if authenticated
    try:
        verify_jwt_in_request(optional=True)
        user_identity = get_jwt_identity()
    except Exception:
        user_identity = None
        
    # Role-based restriction if officer
    if user_identity:
        auth_user = User.query.get(int(user_identity))
        if auth_user and auth_user.role == 'officer':
            if auth_user.officer_profile:
                query = query.filter_by(assigned_officer_id=auth_user.officer_profile.id)
            elif auth_user.department_id:
                query = query.filter_by(department_id=auth_user.department_id)
        elif auth_user and auth_user.role == 'dept_head' and auth_user.department_id:
            query = query.filter_by(department_id=auth_user.department_id)
        
    citizen_id = request.args.get('citizen_id')
    if citizen_id:
        query = query.filter_by(citizen_id=int(citizen_id))
    elif request.args.get('my_only', 'false').lower() == 'true' and user_identity:
        query = query.filter_by(citizen_id=int(user_identity))
        
    dept_id = request.args.get('department_id')
    if dept_id:
        query = query.filter_by(department_id=int(dept_id))
        
    officer_id = request.args.get('officer_id')
    if officer_id:
        query = query.filter_by(assigned_officer_id=int(officer_id))
        
    status = request.args.get('status')
    if status and status != 'all':
        query = query.filter_by(status=status)
        
    priority = request.args.get('priority')
    if priority and priority != 'all':
        query = query.filter_by(priority_level=priority)
        
    ward = request.args.get('ward')
    if ward and ward != 'all':
        query = query.filter(Complaint.ward.ilike(f"%{ward}%"))
        
    master_id = request.args.get('master_id')
    if master_id:
        query = query.filter_by(master_complaint_id=int(master_id))
        
    search = request.args.get('search')
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            db.or_(
                Complaint.title.ilike(search_filter),
                Complaint.description.ilike(search_filter),
                Complaint.complaint_code.ilike(search_filter),
                Complaint.address.ilike(search_filter),
                Complaint.category.ilike(search_filter)
            )
        )
        
    complaints = query.order_by(Complaint.created_at.desc()).all()
    return jsonify({
        'count': len(complaints),
        'complaints': [c.to_dict() for c in complaints]
    }), 200

@complaints_bp.route('/<int:comp_id>', methods=['GET'])
def get_complaint(comp_id):
    complaint = Complaint.query.get(comp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
        
    data = complaint.to_dict()
    
    # Include history timeline
    timeline = [h.to_dict() for h in complaint.status_history.all()]
    data['timeline'] = timeline
    
    # If part of master complaint, include sibling complaints
    if complaint.master_complaint:
        data['master_details'] = complaint.master_complaint.to_dict(include_linked=True)
        
    return jsonify({'complaint': data}), 200

@complaints_bp.route('/<int:comp_id>/status', methods=['PATCH'])
@jwt_required()
def update_complaint_status(comp_id):
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
        
    complaint = Complaint.query.get(comp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
        
    data = request.get_json() or {}
    new_status = data.get('status')
    notes = data.get('notes', f"Status updated to {new_status}")
    
    valid_statuses = [
        'submitted', 'under_ai_analysis', 'assigned', 'accepted',
        'in_progress', 'resolution_submitted', 'verification_pending',
        'resolved', 'reopened'
    ]
    if new_status not in valid_statuses:
        return jsonify({'error': f'Invalid status. Allowed: {valid_statuses}'}), 400
        
    prev_status = complaint.status
    complaint.status = new_status
    
    # Also sync master complaint status
    if complaint.master_complaint:
        complaint.master_complaint.status = new_status
        if new_status == 'resolved':
            complaint.master_complaint.resolved_at = datetime.utcnow()
            
    # Add history
    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        master_complaint_id=complaint.master_complaint_id,
        previous_status=prev_status,
        new_status=new_status,
        changed_by_id=current_user_id,
        notes=notes
    )
    db.session.add(history)
    
    # Notify citizen
    notif = Notification(
        user_id=complaint.citizen_id,
        title=f"Status Update: {complaint.complaint_code}",
        message=f"Your complaint status has changed from {prev_status} to {new_status}. Note: {notes}",
        type='status_change',
        complaint_id=complaint.id,
        master_complaint_id=complaint.master_complaint_id
    )
    db.session.add(notif)
    
    db.session.commit()
    return jsonify({
        'message': 'Status updated successfully',
        'complaint': complaint.to_dict()
    }), 200

@complaints_bp.route('/<int:comp_id>/officer-action', methods=['POST'])
@jwt_required()
def officer_action(comp_id):
    """
    Officer accepts or rejects assignment.
    """
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    if not user or user.role != 'officer':
        return jsonify({'error': 'Only officers can respond to assignments'}), 403
        
    complaint = Complaint.query.get(comp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
        
    data = request.get_json() or {}
    action = data.get('action')  # accept or reject
    reason = data.get('reason', '')
    
    prev_status = complaint.status
    if action == 'accept':
        complaint.status = 'accepted'
        notes = "Officer accepted the work assignment and initiated inspection."
    elif action == 'reject':
        complaint.status = 'submitted'
        complaint.rejection_reason = reason
        notes = f"Officer rejected assignment. Reason: {reason}"
        if complaint.officer:
            complaint.officer.active_cases_count = max(0, complaint.officer.active_cases_count - 1)
        complaint.assigned_officer_id = None
    else:
        return jsonify({'error': 'Action must be accept or reject'}), 400
        
    if complaint.master_complaint:
        complaint.master_complaint.status = complaint.status
        if action == 'reject':
            complaint.master_complaint.assigned_officer_id = None
            
    # Add history
    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        master_complaint_id=complaint.master_complaint_id,
        previous_status=prev_status,
        new_status=complaint.status,
        changed_by_id=current_user_id,
        notes=notes
    )
    db.session.add(history)
    
    db.session.commit()
    return jsonify({
        'message': f"Assignment {action}ed successfully",
        'complaint': complaint.to_dict()
    }), 200

@complaints_bp.route('/<int:comp_id>/resolution', methods=['POST'])
@jwt_required()
def submit_resolution(comp_id):
    """
    Officer submits resolution with before/after photos and notes.
    Sets status to 'verification_pending' for Dept Head review.
    """
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    if not user or user.role != 'officer':
        return jsonify({'error': 'Only officers can submit resolution evidence'}), 403
        
    complaint = Complaint.query.get(comp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
        
    officer = user.officer_profile
    if not officer:
        return jsonify({'error': 'Officer profile not found'}), 404
        
    data = request.get_json() or {}
    before_img = data.get('before_image_url') or complaint.image_url
    after_img = data.get('after_image_url')
    work_notes = data.get('work_notes', '').strip()
    materials_used = data.get('materials_used', '')
    time_spent = float(data.get('time_spent_hours', 2.0))
    
    if not work_notes:
        return jsonify({'error': 'Work notes are required to document the resolution'}), 400
        
    # Create or update resolution evidence
    evidence = ResolutionEvidence.query.filter_by(
        master_complaint_id=complaint.master_complaint_id
    ).first()
    
    if not evidence:
        evidence = ResolutionEvidence(
            master_complaint_id=complaint.master_complaint_id,
            complaint_id=complaint.id,
            officer_id=officer.id,
            before_image_url=before_img,
            after_image_url=after_img,
            work_notes=work_notes,
            materials_used=materials_used,
            time_spent_hours=time_spent
        )
        db.session.add(evidence)
    else:
        evidence.before_image_url = before_img
        evidence.after_image_url = after_img
        evidence.work_notes = work_notes
        evidence.materials_used = materials_used
        evidence.time_spent_hours = time_spent
        evidence.submitted_at = datetime.utcnow()
        evidence.is_verified = False
        
    prev_status = complaint.status
    complaint.status = 'verification_pending'
    if complaint.master_complaint:
        complaint.master_complaint.status = 'verification_pending'
        
    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        master_complaint_id=complaint.master_complaint_id,
        previous_status=prev_status,
        new_status='verification_pending',
        changed_by_id=current_user_id,
        notes=f"Officer submitted resolution evidence with photos. Ready for Department Head sign-off."
    )
    db.session.add(history)
    
    # Notify Department Head
    dept = complaint.department
    if dept and dept.head_id:
        head_notif = Notification(
            user_id=dept.head_id,
            title=f"Verification Pending: #{complaint.master_complaint.master_code if complaint.master_complaint else complaint.complaint_code}",
            message=f"Officer {user.name} submitted resolution for {complaint.title}. Please review and approve/reject.",
            type='resolution',
            complaint_id=complaint.id,
            master_complaint_id=complaint.master_complaint_id
        )
        db.session.add(head_notif)
        
    db.session.commit()
    return jsonify({
        'message': 'Resolution submitted for Department Head verification',
        'complaint': complaint.to_dict()
    }), 200

@complaints_bp.route('/<int:comp_id>/verify', methods=['POST'])
@jwt_required()
def verify_resolution(comp_id):
    """
    Department Head approves or rejects the submitted resolution.
    If approved: marks Master and all linked complaints as Resolved.
    """
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    if not user or user.role not in ['dept_head', 'admin']:
        return jsonify({'error': 'Only Department Heads or Super Admins can verify resolution'}), 403
        
    complaint = Complaint.query.get(comp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
        
    data = request.get_json() or {}
    decision = data.get('decision')  # approve or reject
    notes = data.get('notes', '')
    
    evidence = ResolutionEvidence.query.filter_by(
        master_complaint_id=complaint.master_complaint_id
    ).first()
    
    if not evidence:
        return jsonify({'error': 'No resolution evidence submitted for this complaint'}), 400
        
    now = datetime.utcnow()
    master = complaint.master_complaint
    
    if decision == 'approve':
        evidence.is_verified = True
        evidence.verified_by_id = current_user_id
        evidence.verified_at = now
        evidence.verification_notes = notes
        
        # Mark master as resolved
        if master:
            master.status = 'resolved'
            master.resolved_at = now
            # Decrease officer caseload
            if master.officer:
                master.officer.active_cases_count = max(0, master.officer.active_cases_count - 1)
                
            # Update ALL linked citizen complaints and notify each citizen!
            linked = master.linked_complaints.all()
            for c in linked:
                c.status = 'resolved'
                h = ComplaintStatusHistory(
                    complaint_id=c.id,
                    master_complaint_id=master.id,
                    previous_status='verification_pending',
                    new_status='resolved',
                    changed_by_id=current_user_id,
                    notes=f"Resolution verified & approved by Dept Head {user.name}. Case closed."
                )
                db.session.add(h)
                
                notif = Notification(
                    user_id=c.citizen_id,
                    title=f"Issue Resolved: #{c.complaint_code}",
                    message=f"Great news! Your civic complaint regarding '{c.title}' has been successfully resolved and inspected. Please leave your feedback.",
                    type='resolution',
                    complaint_id=c.id,
                    master_complaint_id=master.id
                )
                db.session.add(notif)
        else:
            complaint.status = 'resolved'
            
    elif decision == 'reject':
        evidence.is_verified = False
        evidence.rejection_reason = notes
        
        # Send back to In Progress
        if master:
            master.status = 'in_progress'
            for c in master.linked_complaints.all():
                c.status = 'in_progress'
                h = ComplaintStatusHistory(
                    complaint_id=c.id,
                    master_complaint_id=master.id,
                    previous_status='verification_pending',
                    new_status='in_progress',
                    changed_by_id=current_user_id,
                    notes=f"Resolution rejected by Dept Head: {notes}. Additional repair work required."
                )
                db.session.add(h)
                
        # Notify officer
        if evidence.officer and evidence.officer.user:
            off_notif = Notification(
                user_id=evidence.officer.user.id,
                title=f"Resolution Rejected: #{master.master_code if master else complaint.complaint_code}",
                message=f"Resolution was rejected by Dept Head: {notes}. Please review and resubmit.",
                type='resolution',
                complaint_id=complaint.id,
                master_complaint_id=master.id if master else None
            )
            db.session.add(off_notif)
    else:
        return jsonify({'error': 'Decision must be approve or reject'}), 400
        
    db.session.commit()
    return jsonify({
        'message': f"Resolution {decision}d successfully",
        'complaint': complaint.to_dict()
    }), 200

@complaints_bp.route('/<int:comp_id>/reassign', methods=['POST'])
@jwt_required()
def reassign_officer(comp_id):
    """
    Department Head reassigns responsible officer.
    """
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)
    if not user or user.role not in ['dept_head', 'admin']:
        return jsonify({'error': 'Unauthorized'}), 403
        
    complaint = Complaint.query.get(comp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
        
    data = request.get_json() or {}
    new_officer_id = data.get('officer_id')
    new_officer = Officer.query.get(new_officer_id)
    if not new_officer:
        return jsonify({'error': 'Target officer not found'}), 404
        
    # Free old officer
    old_officer = complaint.officer
    if old_officer:
        old_officer.active_cases_count = max(0, old_officer.active_cases_count - 1)
        
    # Assign new officer
    complaint.assigned_officer_id = new_officer.id
    new_officer.active_cases_count += 1
    
    if complaint.master_complaint:
        complaint.master_complaint.assigned_officer_id = new_officer.id
        # Update sibling complaints
        for c in complaint.master_complaint.linked_complaints.all():
            c.assigned_officer_id = new_officer.id
            
    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        master_complaint_id=complaint.master_complaint_id,
        previous_status=complaint.status,
        new_status=complaint.status,
        changed_by_id=current_user_id,
        notes=f"Reassigned to {new_officer.user.name} ({new_officer.designation}) by Dept Head."
    )
    db.session.add(history)
    
    # Notify new officer
    notif = Notification(
        user_id=new_officer.user_id,
        title="Reassigned Case",
        message=f"You have been assigned to case #{complaint.master_complaint.master_code if complaint.master_complaint else complaint.complaint_code} ({complaint.title}).",
        type='assignment',
        complaint_id=complaint.id
    )
    db.session.add(notif)
    
    db.session.commit()
    return jsonify({
        'message': 'Officer reassigned successfully',
        'complaint': complaint.to_dict()
    }), 200

@complaints_bp.route('/<int:comp_id>/confirm', methods=['POST'])
@jwt_required()
def confirm_complaint(comp_id):
    """
    Community confirmation: "confirm_exists" or "report_worsened".
    Prevents repeated confirmations by the same account.
    Dynamically recalculates priority score!
    """
    current_user_id = int(get_jwt_identity())
    complaint = Complaint.query.get(comp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
        
    master = complaint.master_complaint
    if not master:
        return jsonify({'error': 'Master complaint record missing'}), 400
        
    # Check if this citizen already confirmed
    existing = CommunityConfirmation.query.filter_by(
        master_complaint_id=master.id,
        citizen_id=current_user_id
    ).first()
    
    if existing:
        return jsonify({'error': 'You have already submitted community confirmation for this issue.'}), 409
        
    data = request.get_json() or {}
    conf_type = data.get('confirmation_type', 'confirm_exists')  # confirm_exists or report_worsened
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
        
    # Dynamic priority recalculation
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
    
    # Sync with complaint
    complaint.priority_score = recal['priority_score']
    complaint.priority_level = recal['priority_level']
    
    db.session.commit()
    return jsonify({
        'message': 'Community confirmation recorded. Priority score updated.',
        'community_confirmations': master.community_confirmations,
        'community_worsened_count': master.community_worsened_count,
        'priority_score': master.priority_score,
        'priority_level': master.priority_level
    }), 201

@complaints_bp.route('/<int:comp_id>/feedback', methods=['POST'])
@jwt_required()
def submit_feedback(comp_id):
    """
    Citizen submits rating and satisfaction feedback on resolved complaint.
    """
    current_user_id = int(get_jwt_identity())
    complaint = Complaint.query.get(comp_id)
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
        
    if complaint.citizen_id != current_user_id:
        return jsonify({'error': 'Only the reporting citizen can submit feedback'}), 403
        
    data = request.get_json() or {}
    rating = int(data.get('rating', 5))
    comments = data.get('comments', '')
    is_satisfied = bool(data.get('is_satisfied', True))
    
    existing = Feedback.query.filter_by(complaint_id=complaint.id).first()
    if existing:
        existing.rating = rating
        existing.comments = comments
        existing.is_satisfied = is_satisfied
    else:
        fb = Feedback(
            complaint_id=complaint.id,
            citizen_id=current_user_id,
            rating=rating,
            comments=comments,
            is_satisfied=is_satisfied
        )
        db.session.add(fb)
        
    # Update officer rating slightly
    if complaint.officer:
        off = complaint.officer
        off.rating = round((off.rating * 0.85) + (rating * 0.15), 1)
        
    db.session.commit()
    return jsonify({'message': 'Thank you! Your feedback has been recorded.'}), 200
