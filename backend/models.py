from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, JSON
import datetime
from .database import Base

class ConsentRecord(Base):
    __tablename__ = "consents"

    id = Column(Integer, primary_key=True, index=True)
    consent_id = Column(String, unique=True, index=True)
    status = Column(String, default="ACTIVE")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    expires_at = Column(DateTime)

class ScoreRecord(Base):
    __tablename__ = "scores"

    id = Column(Integer, primary_key=True, index=True)
    consent_token = Column(String, index=True)
    partner_id = Column(String, index=True)
    
    # We store the 18-dim feature vector as JSON
    feature_vector = Column(JSON, nullable=True)
    
    score = Column(Integer)
    audit_id = Column(String, unique=True, index=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
