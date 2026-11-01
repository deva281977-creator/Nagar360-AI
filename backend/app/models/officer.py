from datetime import datetime
from app import db

class Officer(db.Model):
    __tablename__ = 'officers'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='CASCADE'), nullable=False)
    employee_id = db.Column(db.String(50), unique=True, nullable=False, index=True)
    designation = db.Column(db.String(100), default='Junior Engineer')
    ward_coverage = db.Column(db.String(100), default='All Wards')
    max_active_cases = db.Column(db.Integer, default=15)
    active_cases_count = db.Column(db.Integer, default=0)
    rating = db.Column(db.Float, default=4.8)
    is_available = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    assigned_complaints = db.relationship('Complaint', backref='officer', foreign_keys='Complaint.assigned_officer_id', lazy='dynamic')
    assigned_masters = db.relationship('MasterComplaint', backref='officer', foreign_keys='MasterComplaint.assigned_officer_id', lazy='dynamic')
    resolutions = db.relationship('ResolutionEvidence', backref='officer', lazy='dynamic')
    assignments = db.relationship('OfficerAssignment', backref='officer', lazy='dynamic')
    
    def to_dict(self):
        user_data = None
        if self.user:
            user_data = {
                'id': self.user.id,
                'name': self.user.name,
                'email': self.user.email,
                'phone': self.user.phone
            }
        dept_data = None
        if self.department:
            dept_data = {
                'id': self.department.id,
                'name': self.department.name,
                'code': self.department.code
            }
            
        return {
            'id': self.id,
            'user_id': self.user_id,
            'department_id': self.department_id,
            'employee_id': self.employee_id,
            'designation': self.designation,
            'ward_coverage': self.ward_coverage,
            'max_active_cases': self.max_active_cases,
            'active_cases_count': self.active_cases_count,
            'rating': self.rating,
            'is_available': self.is_available,
            'workload_pct': round((self.active_cases_count / self.max_active_cases) * 100, 1) if self.max_active_cases else 0,
            'user': user_data,
            'department': dept_data,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
