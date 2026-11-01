from datetime import datetime
from app import db

class ComplaintLink(db.Model):
    __tablename__ = 'complaint_links'
    
    id = db.Column(db.Integer, primary_key=True)
    master_id = db.Column(db.Integer, db.ForeignKey('master_complaints.id', ondelete='CASCADE'), nullable=False)
    complaint_id = db.Column(db.Integer, db.ForeignKey('complaints.id', ondelete='CASCADE'), nullable=False)
    similarity_score = db.Column(db.Float, default=0.0)
    distance_meters = db.Column(db.Float, default=0.0)
    link_type = db.Column(db.String(20), default='auto')  # auto, manual, flagged_review
    linked_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationship to complaint
    complaint = db.relationship('Complaint', backref=db.backref('link_record', uselist=False))
    
    def to_dict(self):
        return {
            'id': self.id,
            'master_id': self.master_id,
            'complaint_id': self.complaint_id,
            'similarity_score': self.similarity_score,
            'distance_meters': self.distance_meters,
            'link_type': self.link_type,
            'linked_at': self.linked_at.isoformat() if self.linked_at else None,
            'complaint': self.complaint.to_dict(compact=True) if self.complaint else None
        }
