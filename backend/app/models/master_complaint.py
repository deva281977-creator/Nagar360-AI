from datetime import datetime
from app import db

class MasterComplaint(db.Model):
    __tablename__ = 'master_complaints'
    
    id = db.Column(db.Integer, primary_key=True)
    master_code = db.Column(db.String(30), unique=True, nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='RESTRICT'), nullable=False)
    category = db.Column(db.String(100), nullable=False)
    priority_level = db.Column(db.String(20), default='medium')  # low, medium, high, critical
    priority_score = db.Column(db.Float, default=50.0)
    priority_factors = db.Column(db.Text, nullable=True)  # JSON breakdown
    status = db.Column(db.String(30), default='submitted')
    # submitted, under_ai_analysis, assigned, accepted, in_progress, resolution_submitted, verification_pending, resolved, reopened
    
    assigned_officer_id = db.Column(db.Integer, db.ForeignKey('officers.id', ondelete='SET NULL'), nullable=True)
    
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    address = db.Column(db.String(255), nullable=True)
    landmark = db.Column(db.String(150), nullable=True)
    ward = db.Column(db.String(50), nullable=True)
    city = db.Column(db.String(50), default='Chennai')
    
    total_reports_count = db.Column(db.Integer, default=1)
    unique_citizens_count = db.Column(db.Integer, default=1)
    community_confirmations = db.Column(db.Integer, default=0)
    community_worsened_count = db.Column(db.Integer, default=0)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    resolved_at = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    linked_complaints = db.relationship('Complaint', backref='master_complaint', foreign_keys='Complaint.master_complaint_id', lazy='dynamic')
    links = db.relationship('ComplaintLink', backref='master', cascade='all, delete-orphan', lazy='dynamic')
    confirmations = db.relationship('CommunityConfirmation', backref='master_complaint', cascade='all, delete-orphan', lazy='dynamic')
    resolution_evidence = db.relationship('ResolutionEvidence', backref='master_complaint', uselist=False, lazy='joined')
    status_history = db.relationship('ComplaintStatusHistory', backref='master_complaint', lazy='dynamic', order_by='ComplaintStatusHistory.created_at.desc()')
    assignments = db.relationship('OfficerAssignment', backref='master_complaint', lazy='dynamic')
    
    def to_dict(self, include_linked=False):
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
            
        data = {
            'id': self.id,
            'master_code': self.master_code,
            'title': self.title,
            'description': self.description,
            'department_id': self.department_id,
            'department': dept_info,
            'category': self.category,
            'priority_level': self.priority_level,
            'priority_score': self.priority_score,
            'priority_factors': self.priority_factors,
            'status': self.status,
            'assigned_officer_id': self.assigned_officer_id,
            'officer': officer_info,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'address': self.address,
            'landmark': self.landmark,
            'ward': self.ward,
            'city': self.city,
            'total_reports_count': self.total_reports_count,
            'unique_citizens_count': self.unique_citizens_count,
            'community_confirmations': self.community_confirmations,
            'community_worsened_count': self.community_worsened_count,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'resolved_at': self.resolved_at.isoformat() if self.resolved_at else None
        }
        
        if self.resolution_evidence:
            data['resolution_evidence'] = self.resolution_evidence.to_dict()
            
        if include_linked:
            data['linked_complaints'] = [c.to_dict(compact=True) for c in self.linked_complaints.all()]
            
        return data
