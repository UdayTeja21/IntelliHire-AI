import traceback
from app.services.ai.gemini_service import generate_gemini
from app.services.ai.groq_service import generate_groq
from app.services.ai.fallback_service import (
    get_dynamic_fallback_questions,
    get_fallback_resume_analysis,
    get_fallback_answer_evaluation
)
from app.services.ai.parser import extract_json_from_text
from app.services.ai.validator import validate_resume_scores
import logging

logger = logging.getLogger(__name__)

def _orchestrate_gemini_fallback(prompt: str) -> str:
    """
    Resume Analysis Fallback: Gemini -> Local Fallback
    """
    try:
        print("[LLM Orchestrator] Attempting Gemini for Resume Analysis...")
        return generate_gemini(prompt, max_retries=1)
    except Exception as e_gemini:
        print(f"[LLM Orchestrator] Gemini failed: {e_gemini}")
        raise RuntimeError("Primary Resume LLM failed.")

def _orchestrate_groq_fallback(prompt: str) -> str:
    """
    Mock Interview Fallback: Groq -> Local Fallback
    """
    try:
        print("[LLM Orchestrator] Attempting Groq for Mock Interview...")
        return generate_groq(prompt, max_retries=1)
    except Exception as e_groq:
        print(f"[LLM Orchestrator] Groq failed: {e_groq}")
        raise RuntimeError("Primary Interview LLM failed.")

def analyze_resume(resume_text: str, target_role: str, experience_level: str = "Fresher (0-1 years)") -> dict:
    prompt = f"""
You are an elite AI recruitment intelligence engine used by FAANG companies. 
Perform a DEEP, INTELLIGENT, LINE-BY-LINE analysis of this resume for the role: {target_role}
The candidate's stated experience level is: {experience_level}. Use this to adjust your scoring and weightages accordingly.

CRITICAL INSTRUCTION: Every single score, verdict, project review, skill gap, and improvement item MUST be 100% specific to the provided resume text. NEVER output generic boilerplate.
1. "overallVerdict" & "recruiterFirstImpression": Write a candid, resume-specific assessment referencing actual roles, projects, or gaps in this candidate's resume.
2. "communication", "skillRelevance", "resumeStructure": Score each 0-100 independently based on actual clarity, role alignment, and formatting of this resume.
3. "projectAnalysis": You MUST scan and extract EVERY SINGLE project found in the resume as a separate JSON object. Do not skip or group any project.
   - "name": Exact project title from the resume (no hallucinated projects).
   - "summary": 2-3 sentence summary of what the project does, its architecture, and what the candidate actually built.
   - "flaws": Array of specific technical, architectural, or presentation flaws in this project (e.g. missing metrics, no deployment/tests, unclear scale, outdated stack, missing edge-case handling).
   - "projectWeightage": Calculate dynamically based on experience level ({experience_level}).
   - "technologies" & "suggestions": Specific tech stack and actionable fixes for this project.
4. "skillAnalysis": Compare skills extracted from the resume against real-world industry demands for {target_role}. List all "missingCriticalSkills", "trendingSkills", "topSkillsToAdd", and a detailed "skillGapAnalysis".
5. "missingEverything": Perform a complete gap audit of what is missing from the resume overall:
   - "missingSections": Missing standard sections (e.g. Summary, Experience, Certifications, Open Source, Achievements).
   - "missingMetrics": Places where quantifiable impact/numbers are missing.
   - "missingLinksOrCerts": Missing GitHub/Portfolio/LinkedIn/deployed links or certifications.
   - "criticalGapsSummary": Concise summary of everything missing that could get the candidate rejected.
6. "recruiterSimulation": Act as an elite FAANG hiring manager. Provide a deeply critical "technicalImpression", "projectQualityReview", and list any "redFlags".
7. "aiImprovements": Provide tailored "betterSummary", "strongerBulletPoints" (rewritten from actual bullets in the resume), "atsKeywordsToAdd", "powerActionVerbs", and "formattingTips".
8. "improvementRoadmap" & "learningPath": Provide specific step-by-step fixes and a prioritized learning path for the missing skills.
9. "sectionAnalysis": Dynamically extract and analyze ALL key sections present in the resume. Return ONLY valid JSON.
{{
  "atsScore": 85,
  "recruiterScore": 80,
  "technicalStrengthScore": 85,
  "projectQualityScore": 80,
  "communication": 82,
  "skillRelevance": 78,
  "resumeStructure": 84,
  "hiringProbability": 82,
  "overallVerdict": "String (specific to this resume)",
  "recruiterFirstImpression": "String (specific 6-second impression)",
  "projectAnalysis": [
    {{
      "name": "String (exact project title extracted from resume)", "summary": "String (detailed summary of the project)", "flaws": ["String (specific flaw or weakness in this project)"], "level": "Intermediate", "complexityScore": 80, "recruiterValue": 85, 
      "projectWeightage": "<calculated_percentage>%", "technologies": ["React", "Node.js"], "realWorldImpact": "String", "scalability": "String", 
      "deploymentPractices": "String", "strengths": ["String"], "suggestions": ["String"], "optimizedDescription": "String", 
      "keywordsChanged": ["Keyword1 (Added)", "Keyword2 (Improved)"], "aiIntegration": "Yes"
    }}
  ],
  "skillAnalysis": {{
    "skillStrengthScore": 80, "marketRelevanceScore": 85, "hiringDemandScore": 90,
    "technicalSkills": ["String"], "missingCriticalSkills": ["String"], "trendingSkills": ["String"],
    "topSkillsToAdd": ["String"], "skillGapAnalysis": "String"
  }},
  "missingEverything": {{
    "missingSections": ["String"],
    "missingMetrics": ["String"],
    "missingLinksOrCerts": ["String"],
    "criticalGapsSummary": "String"
  }},
  "recruiterSimulation": {{
    "wouldScheduleInterview": true, "hiringConfidence": "High", "reasonForDecision": "String",
    "technicalImpression": "String", "projectQualityReview": "String", "resumeReadabilityReview": "String",
    "standoutElements": ["String"], "redFlags": ["String"]
  }},
  "atsEngine": {{
    "readabilityScore": 90, "keywordDensity": "Optimal", "atsPassPrediction": "High chance to pass",
    "keywordsFound": ["String"], "missingKeywords": ["String"], "whyScoreChanged": "String"
  }},
  "jobMatchAnalysis": {{
    "matchPercentage": 85, "roleCompatibility": "Strong", "yearsExperienceDetected": "3",
    "missingRequirements": ["String"]
  }},
  "sectionAnalysis": {{
    "summary": {{
      "score": 85, "detected": ["String"], "strengths": ["String"], "weaknesses": ["String"], 
      "suggestions": ["String"], "optimizedVersion": "String", "impactfulLines": ["String"], "weakLines": ["String"]
    }},
    "experience": {{
      "score": 85, "detected": ["String"], "strengths": ["String"], "weaknesses": ["String"], 
      "suggestions": ["String"], "optimizedVersion": "String", "impactfulLines": ["String"], "weakLines": ["String"]
    }},
    "education": {{
      "score": 90, "detected": ["String"], "strengths": ["String"], "weaknesses": ["String"], 
      "suggestions": ["String"], "optimizedVersion": "String", "impactfulLines": ["String"], "weakLines": ["String"]
    }},
    "projects": {{
      "score": 88, "detected": ["String"], "strengths": ["String"], "weaknesses": ["String"], 
      "suggestions": ["String"], "optimizedVersion": "String", "impactfulLines": ["String"], "weakLines": ["String"]
    }},
    "skills": {{
      "score": 80, "detected": ["String"], "strengths": ["String"], "weaknesses": ["String"], 
      "suggestions": ["String"], "optimizedVersion": "String", "impactfulLines": ["String"], "weakLines": ["String"]
    }}
  }},
  "aiImprovements": {{
    "betterSummary": "String",
    "strongerBulletPoints": ["String"],
    "atsKeywordsToAdd": ["String"],
    "powerActionVerbs": ["String"],
    "formattingTips": ["String"]
  }},
  "improvementRoadmap": [
    {{"priority": "High", "action": "String", "impact": "String", "timeToComplete": "String"}}
  ],
  "learningPath": [
    {{"skill": "String", "priority": "High", "reason": "String", "resources": ["String"]}}
  ]
}}

Resume:
{resume_text}
"""
    try:
        raw_text = _orchestrate_gemini_fallback(prompt)
        parsed_json = extract_json_from_text(raw_text)
        if not parsed_json:
            raise ValueError("Failed to parse JSON")
        return validate_resume_scores(parsed_json)
    except Exception as e_gemini:
        print(f"[Fallback Triggered] Gemini Resume analysis failed: {e_gemini}. Trying Groq...")
        try:
            raw_text = _orchestrate_groq_fallback(prompt)
            parsed_json = extract_json_from_text(raw_text)
            if not parsed_json:
                raise ValueError("Failed to parse JSON")
            return validate_resume_scores(parsed_json)
        except Exception as e_groq:
            print(f"[Fallback Triggered] Groq Resume analysis failed: {e_groq}. Using algorithmic fallback.")
            return validate_resume_scores(get_fallback_resume_analysis(resume_text, target_role))

def generate_questions(role: str, type: str, difficulty: str, count: int = 10, resume_context: str = None, avoid_questions: list = None) -> list:
    if count == 1:
        role_name = role.split("|")[0].strip()
        return [{
            "question": f"Hi! Thanks for joining today. To kick things off for this {role_name} interview, could you briefly introduce yourself and walk me through your key skills?",
            "category": "Introduction"
        }]

    avoid_prompt = ""
    if avoid_questions and len(avoid_questions) > 0:
        avoid_str = "\n".join([f"- {q}" for q in avoid_questions])
        avoid_prompt = f"\nCRITICAL: DO NOT ask any of the following questions or anything highly similar, as the candidate has already answered them in the past:\n{avoid_str}\n"

    base_prompt_instructions = f"""You are a realistic human interviewer conducting a {difficulty} {type} interview for: '{role}'.
STRICT STYLE RULE:
- Keep EVERY question SHORT, crisp, and natural as spoken aloud: 1 to 2 sentences maximum (under 25–30 words).
- NEVER ask long multi-part paragraphs or combine multiple questions into one.
- Ask ONLY {type} questions (no HR questions in Technical, no coding/tech questions in HR/Behavioral).{avoid_prompt}"""

    if resume_context:
        prompt = f"""{base_prompt_instructions}
Base the questions on the candidate's resume below (and any [TARGETED GAPS & MISSING AREAS TO PROBE] if present).
Start with a brief self-intro, then 1-2 skill questions, 2-3 follow-ups per project (covering 2-3 projects max, ~6 project questions total), and finish with 3 core technical/missing-skill questions.

Resume:
{resume_context}

Return ONLY a JSON array of {count} objects: [{{"question": "string", "category": "string"}}]"""
    else:
        prompt = f"""{base_prompt_instructions}

Return ONLY a JSON array of {count} objects: [{{"question": "string", "category": "string"}}]"""

    def process_result(raw):
        res = extract_json_from_text(raw)
        if isinstance(res, list) and len(res) > 0:
            return res
        elif isinstance(res, dict):
            for val in res.values():
                if isinstance(val, list) and len(val) > 0:
                    return val
        raise ValueError("Invalid JSON format for questions.")

    try:
        raw_text = _orchestrate_groq_fallback(prompt)
        return process_result(raw_text)
    except Exception as e_groq:
        print(f"[Fallback Triggered] Groq Question generation failed: {e_groq}. Trying Gemini...")
        try:
            raw_text = _orchestrate_gemini_fallback(prompt)
            return process_result(raw_text)
        except Exception as e_gemini:
            print(f"[Fallback Triggered] Gemini Question generation failed: {e_gemini}. Using algorithmic fallback.")
            return get_dynamic_fallback_questions(role, type, difficulty, count)


def generate_next_question(role: str, type: str, difficulty: str, history: list, resume_context: str = None) -> dict:
    history_text = "\n".join([f"Q{i+1}: {h['question']}\nA{i+1}: {h['answer']}" for i, h in enumerate(history)])
    q_num = len(history) + 1

    if type.lower() == "technical":
        if q_num == 2:
            stage_instruction = "STAGE (Q2 - Resume Skills): Based on their intro and resume skills, ask ONE short question about a core programming language, framework, or skill they listed."
        elif q_num in (3, 4, 5):
            stage_instruction = f"STAGE (Q{q_num} - Project 1 Deep-Dive): Ask a short, natural follow-up about their FIRST/main project (max 2-3 questions total on this project). Build directly on their last answer if Q4/Q5."
        elif q_num in (6, 7):
            stage_instruction = f"STAGE (Q{q_num} - Switch to Another Project): If their resume has a SECOND/THIRD project not yet covered, switch to that project now and ask a crisp question (or follow up on it). If they only have 1 project, ask a core technical skill question instead."
        else:
            stage_instruction = f"STAGE (Q{q_num} - Core Technical & Role Concepts): Move away from projects. Ask a crisp, practical technical or missing-skill question relevant to '{role}' (e.g., debugging, APIs, databases, system behavior, or role fundamentals)."
    else:
        stage_instruction = f"STAGE (Q{q_num} - {type}): Ask ONE short, realistic {type} follow-up question building naturally on their intro or previous answer."

    prompt = f"""You are a realistic human interviewer conducting a {difficulty} {type} interview for: '{role}'.
This is Question {q_num} of 10.

{stage_instruction}

Conversation history so far:
{history_text}
"""
    if resume_context:
        prompt += f"\nCandidate's Resume:\n{resume_context}\n"

    prompt += """
STRICT RULES:
1. LENGTH: Maximum 1 to 2 short sentences (under 25-30 words). Sound like a real human speaking in an interview — NEVER ask long multi-part paragraphs.
2. NATURAL FLOW: Acknowledge or build briefly on what they just said when following up, and never repeat a project/topic once 2-3 questions on it have already been asked.
3. CATEGORY: Ask ONLY """ + type + """ questions.
Return ONLY a JSON object: {"question": "string", "category": "string"}"""

    def process_result(raw):
        res = extract_json_from_text(raw)
        if isinstance(res, dict) and "question" in res:
            return res
        if isinstance(res, list) and len(res) > 0 and "question" in res[0]:
            return res[0]
        raise ValueError("Invalid JSON format for next question.")

    try:
        raw_text = _orchestrate_groq_fallback(prompt)
        return process_result(raw_text)
    except Exception as e_groq:
        print(f"[Fallback Triggered] Groq Next Question failed: {e_groq}. Trying Gemini...")
        try:
            raw_text = _orchestrate_gemini_fallback(prompt)
            return process_result(raw_text)
        except Exception as e_gemini:
            print(f"[Fallback Triggered] Gemini Next Question failed: {e_gemini}. Using fallback.")
            return {"question": f"Could you elaborate more on your experience with {role} technologies?", "category": "General"}


def evaluate_answer(question: str, answer: str, role: str) -> dict:
    prompt = f"""You are a FAANG hiring manager. Evaluate this {role} interview answer.
Question: {question}
Answer: {answer}

Perform a rigorous analysis. Evaluate confidence (based on phrasing and assertiveness) and communication skills. Count filler words if they appear (um, like, you know).

Return ONLY valid JSON: 
{{
  "score": <0-100>, 
  "feedback": "string", 
  "strengths": ["string"], 
  "weaknesses": ["string"], 
  "suggestedAnswer": "string",
  "confidenceScore": <0-100>,
  "communicationMetrics": {{
    "fillerWords": <int>,
    "pace": "string",
    "clarity": "string"
  }}
}}"""
    
    def process_eval(raw):
        res = extract_json_from_text(raw)
        if isinstance(res, dict) and "score" in res:
            return res
        raise ValueError("Invalid JSON format for answer evaluation.")

    try:
        raw_text = _orchestrate_groq_fallback(prompt)
        return process_eval(raw_text)
    except Exception as e_groq:
        print(f"[Fallback Triggered] Groq Answer evaluation failed: {e_groq}. Trying Gemini...")
        try:
            raw_text = _orchestrate_gemini_fallback(prompt)
            return process_eval(raw_text)
        except Exception as e_gemini:
            print(f"[Fallback Triggered] Gemini Answer evaluation failed: {e_gemini}. Using algorithmic fallback.")
            return get_fallback_answer_evaluation(question, answer, role)
