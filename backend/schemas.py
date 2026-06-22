from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

# --- Requests ---

class ConsentRequest(BaseModel):
    # E.g. which data types the user agreed to share
    data_types: List[str] = ["upi", "telecom", "geo", "gst"]

class ScoreRequest(BaseModel):
    consent_token: str
    partner_id: str
    feature_vector: Optional[List[float]] = None
    score: Optional[int] = None
    audit_id: Optional[str] = None

# --- Responses ---

class ConsentResponse(BaseModel):
    consent_id: str
    status: str
    expires_at: datetime

class ScoreResponse(BaseModel):
    score: int
    eligibility: str
    rate: str
    max_loan: int
    computed_in_ms: int
    audit_id: str

class HealthResponse(BaseModel):
    status: str
    model_version: str
    uptime_s: float
