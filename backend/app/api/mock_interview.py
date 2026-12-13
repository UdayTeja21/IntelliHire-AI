from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from app.services.groq_service import groq_service

router = APIRouter()

class InterviewSetupRequest(BaseModel):
    role: str
    difficulty: str
    context: Optional[str] = ""

class InterviewAnswerRequest(BaseModel):
    question: str
    answer: str

@router.post("/question")
async def get_question(request: InterviewSetupRequest):
    """
    Generates a new interview question based on role and difficulty.
    """
    try:
        question = groq_service.generate_interview_question(
            role=request.role, 
            difficulty=request.difficulty, 
            context=request.context
        )
        return {"question": question}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/evaluate")
async def evaluate_answer(request: InterviewAnswerRequest):
    """
    Evaluates the candidate's answer to an interview question.
    """
    try:
        evaluation = groq_service.evaluate_answer(
            question=request.question,
            answer=request.answer
        )
        return evaluation
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
