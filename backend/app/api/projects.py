from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.domain import Project, Application, Service, User
from app.api.deps import get_current_user

router = APIRouter()

@router.get("/projects")
def list_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    projects = db.query(Project).all()
    results = []
    for p in projects:
        apps = []
        for app in p.applications:
            services = []
            for svc in app.services:
                services.append({"id": svc.id, "name": svc.name, "category": svc.category})
            apps.append({"id": app.id, "name": app.name, "repository_url": app.repository_url, "services": services})
        results.append({"id": p.id, "name": p.name, "key": p.key, "description": p.description, "applications": apps})
    return results

@router.get("/users")
def list_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    users = db.query(User).all()
    return [{"id": u.id, "full_name": u.full_name, "email": u.email, "role": u.role, "department": u.department} for u in users]
