from fastapi import APIRouter, HTTPException, UploadFile, File, BackgroundTasks
from pydantic import BaseModel
from typing import Optional
from app.worker import parse_resume_background

router = APIRouter()

class ResumeScoreRequest(BaseModel):
    resume_text: str
    job_description: Optional[str] = None

@router.post("/upload")
async def upload_resume(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    """
    Uploads a resume PDF to Supabase storage and triggers background ATS parsing.
    """
    # In a real scenario, we upload `file` to Supabase Storage here.
    # For now, simulate storage path:
    simulated_path = f"https://supabase.local/storage/resumes/{file.filename}"
    
    # Trigger background parsing via Celery
    parse_resume_background.delay(simulated_path)
    
    return {"message": "Resume uploaded successfully. Parsing in background.", "path": simulated_path}

@router.post("/score")
async def score_resume(request: ResumeScoreRequest):
    """
    Scores a parsed resume against a job description.
    """
    # This would call Groq to compare `resume_text` to `job_description`
    # and extract keywords, ATS score, missing skills.
    
    # Simulated response
    return {
        "ats_score": 85,
        "matched_keywords": ["Python", "FastAPI", "React", "PostgreSQL"],
        "missing_skills": ["Docker", "Kubernetes"],
        "grammar_score": 95,
        "recommendations": [
            "Quantify your achievements in the backend developer role.",
            "Add Docker since it's a common requirement for this stack."
        ]
    }
