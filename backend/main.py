import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.database import engine, Base
from app.seed import seed_database
from app.api.auth import router as auth_router
from app.api.incidents import router as incidents_router
from app.api.dashboards import router as dashboards_router
from app.api.analytics import router as analytics_router
from app.api.knowledge_base import router as kb_router
from app.api.audit import router as audit_router
from app.api.projects import router as projects_router

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_database()
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="ResolveIQ – Intelligent Software Incident Detection, Root-Cause Analysis & Resolution Platform",
    lifespan=lifespan
)

# CORS configuration for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded attachments safely
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include API Routers
app.include_router(auth_router, prefix=f"{settings.API_V1_STR}/auth", tags=["Auth"])
app.include_router(incidents_router, prefix=f"{settings.API_V1_STR}/incidents", tags=["Incidents"])
app.include_router(dashboards_router, prefix=f"{settings.API_V1_STR}/dashboards", tags=["Dashboards"])
app.include_router(analytics_router, prefix=f"{settings.API_V1_STR}/analytics", tags=["Analytics"])
app.include_router(kb_router, prefix=f"{settings.API_V1_STR}/knowledge-base", tags=["Knowledge Base"])
app.include_router(audit_router, prefix=f"{settings.API_V1_STR}/audit-logs", tags=["Audit Logs"])
app.include_router(projects_router, prefix=f"{settings.API_V1_STR}", tags=["Projects & Users"])

@app.get("/")
def root():
    return {
        "platform": settings.PROJECT_NAME,
        "status": "OPERATIONAL",
        "tagline": "From Production Incident to Verified Resolution.",
        "version": settings.VERSION,
        "docs_url": "/docs"
    }

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Professional error response without exposing internal server stack traces to clients
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal system error occurred. The incident tracking team has been alerted."}
    )
