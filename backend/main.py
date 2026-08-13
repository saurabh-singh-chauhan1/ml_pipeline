from datetime import datetime

import httpx
from database import engine, Base, SessionLocal
from models import RepositoryAnalysis
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from github_api import get_repository, analyze_repository

app = FastAPI(
    title="GitHub Codebase Analysis Platform",
    description="Analyze GitHub repositories and generate codebase insights.",
    version="1.0.0",
)

Base.metadata.create_all(bind=engine)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "GitHub Codebase Analysis Platform API",
        "status": "running",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "backend",
    }


def _handle_github_error(exc: httpx.HTTPStatusError):
    status = exc.response.status_code

    if status == 403:
        raise HTTPException(
            status_code=403,
            detail="GitHub API rate limit reached. Please try again later.",
        )

    if status == 401:
        raise HTTPException(
            status_code=401,
            detail="GitHub authentication failed. Please check the API configuration.",
        )

    raise HTTPException(
        status_code=502,
        detail="GitHub API request failed.",
    )

@app.get("/api/repository/{owner}/{repo}")
async def repository_info(owner: str, repo: str):
    try:
        repository = await get_repository(owner, repo)
    except httpx.HTTPStatusError as exc:
        _handle_github_error(exc)

    if repository is None:
        raise HTTPException(
            status_code=404,
            detail="Repository not found",
        )

    return {
        "name": repository["name"],
        "full_name": repository["full_name"],
        "description": repository["description"],
        "stars": repository["stargazers_count"],
        "forks": repository["forks_count"],
        "language": repository["language"],
        "open_issues": repository["open_issues_count"],
        "default_branch": repository["default_branch"],
        "html_url": repository["html_url"],
    }

@app.get("/api/analyze/{owner}/{repo}")
async def analyze(owner: str, repo: str):
    try:
        analysis = await analyze_repository(owner, repo)
    except httpx.HTTPStatusError as exc:
        _handle_github_error(exc)

    if analysis is None:
        raise HTTPException(
            status_code=404,
            detail="Repository not found",
        )

    db = SessionLocal()

    try:
        repository = analysis["repository"]
        statistics = analysis["statistics"]

        record = (
            db.query(RepositoryAnalysis)
            .filter(
                RepositoryAnalysis.owner == owner,
                RepositoryAnalysis.repo == repo,
            )
            .first()
        )

        if record is None:
            record = RepositoryAnalysis(owner=owner, repo=repo)
            db.add(record)

        record.stars = repository["stars"]
        record.forks = repository["forks"]
        record.total_files = statistics["total_files"]
        record.total_directories = statistics["total_directories"]
        record.analyzed_at = datetime.utcnow()

        db.commit()

    finally:
        db.close()

    return analysis

@app.get("/api/history")
def get_history():
    db = SessionLocal()

    try:
        records = (
            db.query(RepositoryAnalysis)
            .order_by(RepositoryAnalysis.analyzed_at.desc())
            .limit(20)
            .all()
        )

        return [
            {
                "id": record.id,
                "owner": record.owner,
                "repo": record.repo,
                "stars": record.stars,
                "forks": record.forks,
                "total_files": record.total_files,
                "total_directories": record.total_directories,
                "analyzed_at": record.analyzed_at,
            }
            for record in records
        ]

    finally:
        db.close()