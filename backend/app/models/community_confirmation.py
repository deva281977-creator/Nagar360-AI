from datetime import datetime
from app import db

class CommunityConfirmation(db.Model):
    __tablename__ = 'community_confirmations'
    
    id = db.Column(db.Integer, primary_key=True)
    master_complaint_id = db.Column(db.Integer, db.ForeignKey('master_complaints.id', ondelete='CASCADE'), nullable=False)
    citizen_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    confirmation_type = db.Column(db.String(30), default='confirm_exists')  # confirm_exists, report_worsened
    note = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    citizen = db.relationship('User', backref='confirmations')
    
    __table_args__ = (
        db.UniqueConstraint('master_complaint_id', 'citizen_id', name='uq_master_citizen_confirmation'),
    )
    
    def to_dict(self):
        return {
            'id': self.id,
            'master_complaint_id': self.master_complaint_id,
            'citizen_id': self.citizen_id,
            'citizen_name': self.citizen.name if self.citizen else 'Citizen',
            'confirmation_type': self.confirmation_type,
            'note': self.note,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
