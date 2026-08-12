import datetime
from typing import Dict, Any

class SLAEngine:
    """Manages response and resolution SLA deadlines and calculates breach risk status."""

    SLA_POLICIES = {
        "CRITICAL": {"response_minutes": 15, "resolution_hours": 4},
        "HIGH": {"response_minutes": 60, "resolution_hours": 8},
        "MEDIUM": {"response_minutes": 240, "resolution_hours": 48},
        "LOW": {"response_minutes": 1440, "resolution_hours": 120}
    }

    @classmethod
    def calculate_due_date(cls, severity: str, created_at: datetime.datetime) -> datetime.datetime:
        policy = cls.SLA_POLICIES.get(severity.upper(), cls.SLA_POLICIES["MEDIUM"])
        return created_at + datetime.timedelta(hours=policy["resolution_hours"])

    @classmethod
    def evaluate_sla_status(cls, severity: str, created_at: datetime.datetime, resolved_at: datetime.datetime = None) -> Dict[str, Any]:
        due_at = cls.calculate_due_date(severity, created_at)
        now = resolved_at or datetime.datetime.utcnow()

        time_remaining_seconds = (due_at - now).total_seconds()
        is_breached = time_remaining_seconds < 0

        if is_breached:
            status_color = "RED" # Breached
            status_label = "Breached"
        elif time_remaining_seconds < 3600: # Less than 1 hour left
            status_color = "AMBER" # At Risk
            status_label = "At Risk"
        else:
            status_color = "GREEN" # Within SLA
            status_label = "Within SLA"

        hours_remaining = max(0.0, round(time_remaining_seconds / 3600.0, 1))

        return {
            "due_at": due_at.isoformat(),
            "is_breached": is_breached,
            "status_color": status_color,
            "status_label": status_label,
            "hours_remaining": hours_remaining
        }
