from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from app import db

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='citizen')  # citizen, officer, dept_head, admin
    phone = db.Column(db.String(20), nullable=True)
    ward = db.Column(db.String(50), nullable=True)
    city = db.Column(db.String(50), default='Chennai')
    language_pref = db.Column(db.String(10), default='en')  # en, ta
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    complaints = db.relationship('Complaint', backref='citizen', foreign_keys='Complaint.citizen_id', lazy='dynamic')
    officer_profile = db.relationship('Officer', backref='user', uselist=False, lazy='joined')
    notifications = db.relationship('Notification', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    feedbacks = db.relationship('Feedback', backref='citizen', lazy='dynamic')
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
        
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
        
    def to_dict(self):
        dept_info = None
        if self.department:
            dept_info = {
                'id': self.department.id,
                'name': self.department.name,
                'code': self.department.code
            }
        
        officer_data = None
        if self.officer_profile:
            officer_data = {
                'id': self.officer_profile.id,
                'employee_id': self.officer_profile.employee_id,
                'designation': self.officer_profile.designation,
                'ward_coverage': self.officer_profile.ward_coverage,
                'active_cases_count': self.officer_profile.active_cases_count,
                'rating': self.officer_profile.rating,
                'is_available': self.officer_profile.is_available
            }
            
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'role': self.role,
            'phone': self.phone,
            'ward': self.ward,
            'city': self.city,
            'language_pref': self.language_pref,
            'department_id': self.department_id,
            'department': dept_info,
            'officer_profile': officer_data,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
