from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.domain import Incident, User, KnowledgeBaseItem
from app.api.deps import get_current_user
from app.services.sla_engine import SLAEngine

router = APIRouter()

@router.get("/client")
def get_client_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    user_incidents = db.query(Incident).filter(Incident.reported_by_id == current_user.id).all()

    total = len(user_incidents)
    open_cnt = sum(1 for i in user_incidents if i.status not in ["CLOSED", "CANCELLED", "RESOLVED"])
    in_progress = sum(1 for i in user_incidents if i.status in ["INVESTIGATING", "FIX_IN_PROGRESS", "TESTING"])
    waiting_cnt = sum(1 for i in user_incidents if i.status == "WAITING_FOR_CLIENT")
    resolved_cnt = sum(1 for i in user_incidents if i.status == "RESOLVED")
    reopened_cnt = sum(1 for i in user_incidents if i.status == "REOPENED")

    cards = {
        "total": total,
        "open": open_cnt,
        "in_progress": in_progress,
        "waiting": waiting_cnt,
        "resolved": resolved_cnt,
        "reopened": reopened_cnt
    }

    recent = []
    for inc in sorted(user_incidents, key=lambda x: x.updated_at, reverse=True)[:5]:
        recent.append({
            "id": inc.id,
            "incident_number": inc.incident_number,
            "title": inc.title,
            "severity": inc.severity,
            "status": inc.status,
            "updated_at": inc.updated_at.isoformat(),
            "client_confirmed": inc.client_confirmed
        })

    return {"cards": cards, "recent_incidents": recent}

@router.get("/admin")
def get_admin_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    all_incidents = db.query(Incident).all()

    total = len(all_incidents)
    critical_cnt = sum(1 for i in all_incidents if i.severity == "CRITICAL" and i.status not in ["CLOSED", "CANCELLED"])
    open_cnt = sum(1 for i in all_incidents if i.status not in ["CLOSED", "CANCELLED"])
    resolved_cnt = sum(1 for i in all_incidents if i.status in ["RESOLVED", "CLOSED"])

    sla_breaches = 0
    for inc in all_incidents:
        sla_info = SLAEngine.evaluate_sla_status(inc.severity, inc.created_at, inc.resolved_at)
        if sla_info["is_breached"]:
            sla_breaches += 1

    cards = {
        "total_incidents": total,
        "critical_incidents": critical_cnt,
        "open_incidents": open_cnt,
        "resolved_incidents": resolved_cnt,
        "sla_breaches": sla_breaches,
        "avg_resolution_time_hours": 1.5
    }

    # Distributions
    severity_dist = {}
    category_dist = {}
    status_dist = {}

    for inc in all_incidents:
        severity_dist[inc.severity] = severity_dist.get(inc.severity, 0) + 1
        category_dist[inc.category] = category_dist.get(inc.category, 0) + 1
        status_dist[inc.status] = status_dist.get(inc.status, 0) + 1

    return {
        "cards": cards,
        "severity_distribution": severity_dist,
        "category_distribution": category_dist,
        "status_distribution": status_dist
    }

@router.get("/developer")
def get_developer_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    dev_incidents = db.query(Incident).filter(
        (Incident.assigned_developer_id == current_user.id) |
        (Incident.status.in_(["TRIAGED", "ASSIGNED", "INVESTIGATING", "ROOT_CAUSE_IDENTIFIED", "FIX_IN_PROGRESS"]))
    ).all()

    assigned_cnt = len(dev_incidents)
    critical_cnt = sum(1 for i in dev_incidents if i.severity == "CRITICAL")
    investigating_cnt = sum(1 for i in dev_incidents if i.status == "INVESTIGATING")
    fix_in_progress_cnt = sum(1 for i in dev_incidents if i.status == "FIX_IN_PROGRESS")
    ready_for_testing_cnt = sum(1 for i in dev_incidents if i.status == "READY_FOR_TESTING")
    resolved_cnt = sum(1 for i in dev_incidents if i.status in ["RESOLVED", "CLOSED"])

    cards = {
        "assigned": assigned_cnt,
        "critical": critical_cnt,
        "investigating": investigating_cnt,
        "fix_in_progress": fix_in_progress_cnt,
        "ready_for_testing": ready_for_testing_cnt,
        "resolved": resolved_cnt
    }

    recent = []
    for inc in sorted(dev_incidents, key=lambda x: x.updated_at, reverse=True)[:5]:
        recent.append({
            "id": inc.id,
            "incident_number": inc.incident_number,
            "title": inc.title,
            "severity": inc.severity,
            "status": inc.status,
            "updated_at": inc.updated_at.isoformat()
        })

    return {"cards": cards, "recent_incidents": recent}

@router.get("/qa")
def get_qa_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    qa_incidents = db.query(Incident).filter(
        Incident.status.in_(["READY_FOR_TESTING", "TESTING", "RESOLVED", "CLOSED"])
    ).all()

    testing_queue = sum(1 for i in qa_incidents if i.status in ["READY_FOR_TESTING", "TESTING"])
    passed_cnt = sum(1 for i in qa_incidents if i.status in ["RESOLVED", "CLOSED"])
    returned_cnt = sum(1 for i in qa_incidents if i.status == "FIX_IN_PROGRESS")

    cards = {
        "testing_queue": testing_queue,
        "passed": passed_cnt,
        "returned": returned_cnt
    }

    queue_items = []
    for inc in sorted(qa_incidents, key=lambda x: x.updated_at, reverse=True):
        queue_items.append({
            "id": inc.id,
            "incident_number": inc.incident_number,
            "title": inc.title,
            "severity": inc.severity,
            "status": inc.status,
            "updated_at": inc.updated_at.isoformat()
        })

    return {"cards": cards, "queue": queue_items}
