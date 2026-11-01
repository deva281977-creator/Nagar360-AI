from datetime import datetime
from app import db

class ResolutionEvidence(db.Model):
    __tablename__ = 'resolution_evidence'
    
    id = db.Column(db.Integer, primary_key=True)
    master_complaint_id = db.Column(db.Integer, db.ForeignKey('master_complaints.id', ondelete='CASCADE'), nullable=True)
    complaint_id = db.Column(db.Integer, db.ForeignKey('complaints.id', ondelete='CASCADE'), nullable=True)
    officer_id = db.Column(db.Integer, db.ForeignKey('officers.id', ondelete='RESTRICT'), nullable=False)
    
    before_image_url = db.Column(db.String(500), nullable=True)
    after_image_url = db.Column(db.String(500), nullable=True)
    work_notes = db.Column(db.Text, nullable=False)
    materials_used = db.Column(db.Text, nullable=True)
    time_spent_hours = db.Column(db.Float, default=1.0)
    
    # Verification by Department Head
    is_verified = db.Column(db.Boolean, default=False)
    verified_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    verification_notes = db.Column(db.Text, nullable=True)
    rejection_reason = db.Column(db.Text, nullable=True)
    
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)
    verified_at = db.Column(db.DateTime, nullable=True)
    
    verified_by = db.relationship('User', foreign_keys=[verified_by_id])
    
    def to_dict(self):
        return {
            'id': self.id,
            'master_complaint_id': self.master_complaint_id,
            'complaint_id': self.complaint_id,
            'officer_id': self.officer_id,
            'officer_name': self.officer.user.name if (self.officer and self.officer.user) else None,
            'before_image_url': self.before_image_url,
            'after_image_url': self.after_image_url,
            'work_notes': self.work_notes,
            'materials_used': self.materials_used,
            'time_spent_hours': self.time_spent_hours,
            'is_verified': self.is_verified,
            'verified_by_id': self.verified_by_id,
            'verified_by_name': self.verified_by.name if self.verified_by else None,
            'verification_notes': self.verification_notes,
            'rejection_reason': self.rejection_reason,
            'submitted_at': self.submitted_at.isoformat() if self.submitted_at else None,
            'verified_at': self.verified_at.isoformat() if self.verified_at else None
        }
