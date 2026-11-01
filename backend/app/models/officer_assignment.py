from datetime import datetime
from app import db

class OfficerAssignment(db.Model):
    __tablename__ = 'officer_assignments'
    
    id = db.Column(db.Integer, primary_key=True)
    master_complaint_id = db.Column(db.Integer, db.ForeignKey('master_complaints.id', ondelete='CASCADE'), nullable=False)
    officer_id = db.Column(db.Integer, db.ForeignKey('officers.id', ondelete='CASCADE'), nullable=False)
    assigned_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    status = db.Column(db.String(30), default='pending')  # pending, accepted, rejected, reassigned, completed
    rejection_reason = db.Column(db.Text, nullable=True)
    assigned_at = db.Column(db.DateTime, default=datetime.utcnow)
    responded_at = db.Column(db.DateTime, nullable=True)
    
    assigned_by = db.relationship('User', foreign_keys=[assigned_by_id])
    
    def to_dict(self):
        return {
            'id': self.id,
            'master_complaint_id': self.master_complaint_id,
            'officer_id': self.officer_id,
            'officer_name': self.officer.user.name if (self.officer and self.officer.user) else None,
            'assigned_by_id': self.assigned_by_id,
            'assigned_by_name': self.assigned_by.name if self.assigned_by else 'AI Auto-Router',
            'status': self.status,
            'rejection_reason': self.rejection_reason,
            'assigned_at': self.assigned_at.isoformat() if self.assigned_at else None,
            'responded_at': self.responded_at.isoformat() if self.responded_at else None
        }
