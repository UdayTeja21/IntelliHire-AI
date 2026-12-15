from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import routes, auth
from app.core.config import settings
from app.db.database import engine, Base

# Create database tables
Base.metadata.create_all(bind=engine)

from contextlib import asynccontextmanager
from app.core.scheduler import start_scheduler

@asynccontextmanager
async def lifespan(app: FastAPI):
    start_scheduler()
    yield
    # scheduler will close on process exit

# Initialize FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="IntelliHire AI Backend API",
    lifespan=lifespan
)

# Allowed frontend origins
origins = [
    "http://localhost:3000",
    "https://intellihire-ai-eight.vercel.app",
]

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.api import routes, auth, mock_interview, resume

app.include_router(
    auth.router,
    prefix=f"{settings.API_V1_STR}/auth",
    tags=["Authentication"]
)

app.include_router(
    routes.router,
    prefix=settings.API_V1_STR,
    tags=["Core APIs"]
)

app.include_router(
    mock_interview.router,
    prefix=f"{settings.API_V1_STR}/interviews",
    tags=["Mock Interviews"]
)

app.include_router(
    resume.router,
    prefix=f"{settings.API_V1_STR}/resumes",
    tags=["Resume Intelligence Engine"]
)

# Root Endpoint
@app.get("/")
def read_root():
    return {
        "message": f"Welcome to {settings.PROJECT_NAME} API",
        "status": "running",
        "version": "1.0.0"
    }

# Health Check Endpoint
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME
    }