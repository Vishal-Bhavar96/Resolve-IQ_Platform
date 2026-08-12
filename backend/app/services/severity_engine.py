from typing import Tuple

class SeverityEngine:
    """Calculates severity and priority based on incident evidence, impact scope, and environment."""

    @classmethod
    def evaluate(cls, title: str, description: str, category: str, environment: str, error_message: str = "") -> Tuple[str, str]:
        text = f"{title} {description} {category} {error_message}".lower()

        # Critical Criteria
        # - Complete production outage
        # - Payment unavailable
        # - Security breach / auth bypass
        # - Data corruption
        if environment.lower() == "production":
            if any(k in text for k in ["outage", "payment", "cannot checkout", "auth bypass", "data corruption", "database timeout", "500 internal server error", "fatal"]):
                return "CRITICAL", "P1"
            if any(k in text for k in ["api failure", "service down", "crash", "high latency", "unresponsive"]):
                return "HIGH", "P2"

        # High Criteria
        if any(k in text for k in ["api failure", "checkout failure", "login failed", "permission denied"]):
            return "HIGH", "P2"

        # Medium Criteria
        if any(k in text for k in ["slow", "performance", "warning", "incorrect display", "button unresponsive"]):
            return "MEDIUM", "P3"

        # Default Low
        return "LOW", "P4"
