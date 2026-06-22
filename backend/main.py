from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import uuid
import datetime
import time
import os

from . import models, schemas, database
from .database import engine

# Create the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="SahayCredit API", version="1.0.0")

# Allow requests from the local Vite dev server and Vercel preview/production URLs
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "*"], # Restrict "*" in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

START_TIME = time.time()

# ── Endpoints ──

@app.get("/api/v1/health", response_model=schemas.HealthResponse)
def health_check():
    return {
        "status": "ok",
        "model_version": "v1.0-onnx",
        "uptime_s": round(time.time() - START_TIME, 2)
    }

@app.post("/api/v1/consent", response_model=schemas.ConsentResponse)
def create_consent(request: schemas.ConsentRequest, db: Session = Depends(database.get_db)):
    # Mocking Account Aggregator consent generation
    consent_id = f"AA-2024-{uuid.uuid4().hex[:8].upper()}"
    expires = datetime.datetime.utcnow() + datetime.timedelta(days=1)
    
    record = models.ConsentRecord(
        consent_id=consent_id,
        status="ACTIVE",
        expires_at=expires
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    
    return {
        "consent_id": consent_id,
        "status": record.status,
        "expires_at": record.expires_at
    }

def calculate_eligibility(score: int):
    if score >= 700: return "Approved", "11–13%", 240000
    if score >= 600: return "Approved", "14–18%", 150000
    if score >= 500: return "Conditional", "19–24%", 50000
    return "Not Eligible", "N/A", 0

@app.post("/api/v1/score", response_model=schemas.ScoreResponse)
def submit_score(request: schemas.ScoreRequest, db: Session = Depends(database.get_db)):
    start_ms = time.time() * 1000
    
    # 1. In a production scenario, if `feature_vector` and `score` are None,
    # the backend would fetch the AA data via `consent_token` and run the model server-side.
    # For this architecture, we trust the on-device computed score + hash if provided.
    
    score_val = request.score or 0
    audit_id_val = request.audit_id or f"SHA-{uuid.uuid4().hex[:8].upper()}"
    
    # Calculate bands (could also use request fields, but re-verifying server-side is safer)
    eligibility, rate, max_loan = calculate_eligibility(score_val)
    
    # 2. Persist to audit log
    record = models.ScoreRecord(
        consent_token=request.consent_token,
        partner_id=request.partner_id,
        feature_vector=request.feature_vector,
        score=score_val,
        audit_id=audit_id_val
    )
    db.add(record)
    db.commit()
    
    computed_in_ms = int(time.time() * 1000 - start_ms)
    
    return {
        "score": score_val,
        "eligibility": eligibility,
        "rate": rate,
        "max_loan": max_loan,
        "computed_in_ms": computed_in_ms,
        "audit_id": audit_id_val
    }
