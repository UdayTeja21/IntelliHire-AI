import os
from celery import Celery
from dotenv import load_dotenv

load_dotenv()

# We will use Redis as both the broker and backend
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "intellihire_worker",
    broker=REDIS_URL,
    backend=REDIS_URL
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

@celery_app.task
def compute_placement_readiness(student_id: str):
    """
    Background job to compute placement readiness.
    This would pull from DB, run through Groq if needed, and update the readiness score.
    """
    print(f"Computing placement readiness for student {student_id}...")
    # Simulate work
    import time
    time.sleep(2)
    print(f"Finished computing readiness for {student_id}.")
    return {"student_id": student_id, "score": 85}

@celery_app.task
def parse_resume_background(resume_url: str):
    """
    Background job to parse a resume using PyPDF2 and Groq.
    """
    print(f"Parsing resume {resume_url}...")
    return {"status": "parsed"}
