import json
from sqlalchemy.orm import Session
from app.models.domain import AuditLog

class AuditEngine:
    """Immutable audit logging service."""

    @classmethod
    def log_event(
        cls,
        db: Session,
        action: str,
        user_id: int = None,
        user_email: str = None,
        target_type: str = None,
        target_id: str = None,
        details: str = None
    ) -> AuditLog:
        log_entry = AuditLog(
            user_id=user_id,
            user_email=user_email or "system@resolveiq.internal",
            action=action,
            target_type=target_type,
            target_id=str(target_id) if target_id else None,
            details=details
        )
        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)
        return log_entry
