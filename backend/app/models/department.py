from datetime import datetime
from app import db

class Department(db.Model):
    __tablename__ = 'departments'
    
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(30), unique=True, nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    name_ta = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    icon = db.Column(db.String(50), default='Building2')
    head_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    contact_email = db.Column(db.String(120), nullable=True)
    contact_phone = db.Column(db.String(20), nullable=True)
    sla_hours = db.Column(db.Integer, default=48)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    staff = db.relationship('User', backref='department', foreign_keys='User.department_id')
    officers = db.relationship('Officer', backref='department', lazy='dynamic')
    complaints = db.relationship('Complaint', backref='department', lazy='dynamic')
    master_complaints = db.relationship('MasterComplaint', backref='department', lazy='dynamic')
    
    def to_dict(self, include_stats=False):
        data = {
            'id': self.id,
            'code': self.code,
            'name': self.name,
            'name_ta': self.name_ta,
            'description': self.description,
            'icon': self.icon,
            'head_id': self.head_id,
            'contact_email': self.contact_email,
            'contact_phone': self.contact_phone,
            'sla_hours': self.sla_hours,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
        if include_stats:
            from app.models.complaint import Complaint
            data['total_complaints'] = self.complaints.count()
            data['pending_complaints'] = self.complaints.filter(Complaint.status.in_(['submitted', 'under_ai_analysis', 'assigned', 'accepted', 'in_progress'])).count()
            data['resolved_complaints'] = self.complaints.filter_by(status='resolved').count()
            data['officer_count'] = self.officers.count()
        return data
