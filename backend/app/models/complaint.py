from datetime import datetime
from app import db

class Complaint(db.Model):
    __tablename__ = 'complaints'
    
    id = db.Column(db.Integer, primary_key=True)
    complaint_code = db.Column(db.String(30), unique=True, nullable=False, index=True)
    citizen_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    master_complaint_id = db.Column(db.Integer, db.ForeignKey('master_complaints.id', ondelete='SET NULL'), nullable=True)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='RESTRICT'), nullable=False)
    category = db.Column(db.String(100), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    
    severity = db.Column(db.String(20), default='medium')  # low, medium, high, critical
    priority_level = db.Column(db.String(20), default='medium')  # low, medium, high, critical
    priority_score = db.Column(db.Float, default=50.0)
    priority_reasons = db.Column(db.Text, nullable=True)  # JSON string
    
    status = db.Column(db.String(30), default='submitted')
    # submitted, under_ai_analysis, assigned, accepted, in_progress, resolution_submitted, verification_pending, resolved, reopened
    
    assigned_officer_id = db.Column(db.Integer, db.ForeignKey('officers.id', ondelete='SET NULL'), nullable=True)
    
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    address = db.Column(db.String(255), nullable=True)
    landmark = db.Column(db.String(150), nullable=True)
    ward = db.Column(db.String(50), nullable=True)
    city = db.Column(db.String(50), default='Chennai')
    location_accuracy = db.Column(db.Float, nullable=True)  # Accuracy in meters from Geolocation API
    
    image_url = db.Column(db.String(500), nullable=True)
    audio_url = db.Column(db.String(500), nullable=True)
    original_description = db.Column(db.Text, nullable=True)
    ai_generated_description = db.Column(db.Text, nullable=True)
    voice_transcript = db.Column(db.Text, nullable=True)
    reporting_mode = db.Column(db.String(30), default='text')  # text, voice, image, multimodal
    ai_vision_provider = db.Column(db.String(50), nullable=True)
    
    # AI Analysis details
    is_duplicate = db.Column(db.Boolean, default=False)
    duplicate_match_score = db.Column(db.Float, default=0.0)
    ai_confidence = db.Column(db.Float, default=0.88)
    ai_suggested_dept = db.Column(db.String(100), nullable=True)
    ai_suggested_category = db.Column(db.String(100), nullable=True)
    ai_suggested_officer_id = db.Column(db.Integer, nullable=True)
    ai_explanation = db.Column(db.Text, nullable=True)
    
    rejection_reason = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    status_history = db.relationship('ComplaintStatusHistory', backref='complaint', lazy='dynamic', order_by='ComplaintStatusHistory.created_at.desc()')
    feedback = db.relationship('Feedback', backref='complaint', uselist=False, lazy='joined')
    
    def to_dict(self, compact=False):
        citizen_info = None
        if self.citizen:
            citizen_info = {
                'id': self.citizen.id,
                'name': self.citizen.name,
                'email': self.citizen.email,
                'phone': self.citizen.phone
            }
            
        dept_info = None
        if self.department:
            dept_info = {
                'id': self.department.id,
                'name': self.department.name,
                'name_ta': self.department.name_ta,
                'code': self.department.code,
                'icon': self.department.icon
            }
            
        officer_info = None
        if self.officer:
            officer_info = {
                'id': self.officer.id,
                'name': self.officer.user.name if self.officer.user else 'Unknown',
                'employee_id': self.officer.employee_id,
                'designation': self.officer.designation,
                'phone': self.officer.user.phone if self.officer.user else None
            }
            
        base = {
            'id': self.id,
            'complaint_code': self.complaint_code,
            'citizen_id': self.citizen_id,
            'citizen': citizen_info,
            'master_complaint_id': self.master_complaint_id,
            'master_code': self.master_complaint.master_code if self.master_complaint else None,
            'title': self.title,
            'description': self.description,
            'department_id': self.department_id,
            'department': dept_info,
            'category': self.category,
            'severity': self.severity,
            'priority_level': self.priority_level,
            'priority_score': self.priority_score,
            'status': self.status,
            'assigned_officer_id': self.assigned_officer_id,
            'officer': officer_info,
            'ward': self.ward,
            'city': self.city,
            'address': self.address,
            'landmark': self.landmark,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'location_accuracy': self.location_accuracy,
            'image_url': self.image_url,
            'audio_url': self.audio_url,
            'original_description': self.original_description or self.description,
            'ai_generated_description': self.ai_generated_description,
            'voice_transcript': self.voice_transcript,
            'reporting_mode': self.reporting_mode or 'text',
            'ai_vision_provider': self.ai_vision_provider,
            'is_duplicate': self.is_duplicate,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
        
        if compact:
            return base
            
        base['priority_reasons'] = self.priority_reasons
        base['duplicate_match_score'] = self.duplicate_match_score
        base['ai_confidence'] = self.ai_confidence
        base['ai_suggested_dept'] = self.ai_suggested_dept
        base['ai_suggested_category'] = self.ai_suggested_category
        base['ai_explanation'] = self.ai_explanation
        base['rejection_reason'] = self.rejection_reason
        
        # Check master resolution evidence if available
        if self.master_complaint and self.master_complaint.resolution_evidence:
            base['resolution_evidence'] = self.master_complaint.resolution_evidence.to_dict()
            
        if self.feedback:
            base['feedback'] = self.feedback.to_dict()
            
        return base
