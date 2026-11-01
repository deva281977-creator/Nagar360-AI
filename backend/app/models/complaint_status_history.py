from datetime import datetime
from app import db

class ComplaintStatusHistory(db.Model):
    __tablename__ = 'complaint_status_history'
    
    id = db.Column(db.Integer, primary_key=True)
    complaint_id = db.Column(db.Integer, db.ForeignKey('complaints.id', ondelete='CASCADE'), nullable=True)
    master_complaint_id = db.Column(db.Integer, db.ForeignKey('master_complaints.id', ondelete='CASCADE'), nullable=True)
    previous_status = db.Column(db.String(30), nullable=True)
    new_status = db.Column(db.String(30), nullable=False)
    changed_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    changed_by = db.relationship('User', foreign_keys=[changed_by_id])
    
    def to_dict(self):
        return {
            'id': self.id,
            'complaint_id': self.complaint_id,
            'master_complaint_id': self.master_complaint_id,
            'previous_status': self.previous_status,
            'new_status': self.new_status,
            'changed_by_id': self.changed_by_id,
            'changed_by_name': self.changed_by.name if self.changed_by else 'System / AI Engine',
            'notes': self.notes,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
