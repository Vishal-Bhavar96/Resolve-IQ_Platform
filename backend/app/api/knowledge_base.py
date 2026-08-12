from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.domain import KnowledgeBaseItem, User
from app.api.deps import get_current_user
from app.services.knowledge_base_engine import KnowledgeBaseEngine

router = APIRouter()

@router.get("")
def get_knowledge_base(
    q: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(KnowledgeBaseItem)
    if category:
        query = query.filter(KnowledgeBaseItem.category == category)
    
    items = query.order_by(KnowledgeBaseItem.created_at.desc()).all()

    if q:
        similar = KnowledgeBaseEngine.find_similar_incidents(q, "", category or "", items)
        return similar

    results = []
    for item in items:
        results.append({
            "id": item.id,
            "incident_number": item.incident_number,
            "title": item.title,
            "category": item.category,
            "symptoms": item.symptoms,
            "root_cause": item.root_cause,
            "resolution": item.resolution,
            "code_patch": item.code_patch,
            "affected_service": item.affected_service,
            "resolution_time_minutes": item.resolution_time_minutes,
            "created_at": item.created_at.isoformat()
        })
    return results
