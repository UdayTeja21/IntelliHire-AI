# IntelliHire AI

**IntelliHire AI** is an AI-powered resume intelligence and voice-driven mock interview platform. It analyzes resumes line-by-line, audits project flaws and missing skills, launches targeted mock interviews directly from resume gaps, and delivers detailed end-of-interview feedback and readiness analytics.

---

## System Architecture

```mermaid
flowchart LR
    U[Candidate / Recruiter / Placement Officer] --> FE[Next.js 16 Frontend\nTailwind · Recharts · Web Speech + VAD]

    FE -->|REST + JWT / FormData| API[FastAPI Backend\nUvicorn · SQLAlchemy · APScheduler]
    FE -->|Google OAuth| SUPA_AUTH[Supabase Auth]
    API -->|Verify OAuth Token| SUPA_AUTH

    API --> DB[(Supabase PostgreSQL\nUsers · Resumes · Sessions · Questions)]

    API --> AI_ORCH[AI Orchestrator\nbackend/app/services/ai/core.py]
    AI_ORCH -->|Resume Analysis Primary\n& Interview Fallback| GEMINI[Google Gemini\ngemini-3.1-flash-lite]
    AI_ORCH -->|Interview Primary\n& Resume Fallback| GROQ[Groq LLM\nopenai/gpt-oss-120b]
    AI_ORCH -->|Speech-to-Text\nChunked & Fallback| WHISPER[Groq Whisper\nwhisper-large-v3-turbo]
    AI_ORCH -->|Offline Safety Net| FALLBACK[Algorithmic NLP Fallback]

    API -->|Welcome · OTP · Reports · Reminders| SMTP[SMTP Email + fpdf2 PDF]
```

### Architecture Layers

1. **Frontend (`frontend/`)**
   - **Framework:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Framer Motion, Recharts.
   - **Resume Workspace (`/resume`):** Supports PDF/TXT upload or live text paste; renders 6-metric competency radar, section-by-section breakdown, per-project summaries and flaws, complete missing-items audit, recruiter simulation, improvement roadmap, and jsPDF report download.
   - **Targeted Interview Handoff:** Clicking **Start Mock Interview** from resume results passes the resume ID, missing skills, missing keywords, and project flaws to `/interview?autoStart=1` to launch immediately without manual setup.
   - **Voice-Driven Interview (`/interview`):** Uses Web Speech API for instant word-by-word transcription alongside Web Audio API (`AnalyserNode`) silence detection (auto-submits after a 6-second pause) and chunked Groq Whisper (`whisper-large-v3-turbo`) fallback. Scores are deferred until interview completion, followed by a full per-question feedback report.
   - **Role Dashboards:** Dedicated views for Student, Recruiter, Placement Officer, Faculty, and Admin.

2. **Backend (`backend/`)**
   - **API & Auth:** FastAPI (`main.py`), JWT authentication (`python-jose`, `passlib`/`bcrypt`), Supabase OAuth token exchange (`/api/v1/auth/supabase-login`), and OTP password reset.
   - **AI Orchestration (`app/services/ai/`):**
     - **Resume Analysis (`core.py`, `validator.py`, `parser.py`):** Gemini (`gemini-3.1-flash-lite`) → Groq (`openai/gpt-oss-120b`) → algorithmic NLP fallback.
     - **Mock Interviews (`core.py`):** Groq (`openai/gpt-oss-120b`) → Gemini (`gemini-3.1-flash-lite`) → dynamic fallback question bank.
     - **Speech Transcription (`groq_service.py`):** Groq `whisper-large-v3-turbo` via `/api/v1/interview/transcribe`.
   - **Background & Notifications:** `APScheduler` (`app/core/scheduler.py`) for daily consistency reminders, `fpdf2` (`app/services/pdf_service.py`) for PDF performance reports, and `smtplib` (`app/services/email_service.py`) for transactional emails.

3. **Data & Infrastructure**
   - **Database:** PostgreSQL hosted on Supabase (`users`, `resumes`, `interview_sessions`, `interview_questions`), accessed via SQLAlchemy + `psycopg` pooler.
   - **Deployment:** Frontend on Vercel, Backend on Render (`render.yaml`).

---

## Project Structure

```text
IntelliHire AI/
├── backend/
│   ├── main.py                     # FastAPI entrypoint, CORS, routers, lifespan scheduler
│   ├── requirements.txt
│   └── app/
│       ├── api/
│       │   ├── auth.py             # Register, login, Supabase OAuth, OTP password reset
│       │   ├── routes.py           # Resume, interview, stats, recruiter & placement dashboards
│       │   ├── mock_interview.py   # Direct Groq interview endpoints
│       │   └── resume.py           # Resume upload & scoring routes
│       ├── core/
│       │   ├── config.py           # Pydantic settings (.env)
│       │   ├── security.py         # Password hashing & JWT creation
│       │   └── scheduler.py        # APScheduler daily reminder job
│       ├── db/
│       │   ├── database.py         # SQLAlchemy engine & Supabase pooler setup
│       │   └── models.py           # User, Resume, InterviewSession, InterviewQuestion
│       └── services/
│           ├── ai/                 # core.py, gemini_service.py, groq_service.py, parser.py, validator.py, fallback_service.py
│           ├── email_service.py    # SMTP HTML emails & PDF attachments
│           └── pdf_service.py      # Interview PDF report generator
├── frontend/
│   └── src/
│       ├── app/                    # Next.js App Router pages (resume, interview, login, register, dashboards)
│       ├── components/             # Layout, Resume analysis tabs, Toast
│       ├── context/                # AuthContext, NotificationContext, SidebarContext, ThemeContext
│       └── lib/                    # api.js (Axios + JWT), supabaseClient.js
└── render.yaml                     # Render web service configuration
```

---

## Local Setup

### 1. Backend
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Configure `backend/.env` with `DATABASE_URL`, `SECRET_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, and optional `SUPABASE_JWT_SECRET` / `SMTP_PASSWORD`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Configure `frontend/.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:8000`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
