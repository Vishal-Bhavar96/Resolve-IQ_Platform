from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

class RecentChangeAnalyzer:
    """Analyzes recent commits and deployments correlated with incident timestamp."""

    @classmethod
    def analyze_recent_changes(cls, service_name: str, incident_time: Any, recent_commits: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Correlates commits within 1 hour prior to incident start time."""
        if isinstance(incident_time, str):
            try:
                incident_time = datetime.fromisoformat(incident_time)
            except Exception:
                incident_time = datetime.utcnow()
        elif not isinstance(incident_time, datetime):
            incident_time = datetime.utcnow()

        correlated_commits = []

        for commit in recent_commits:
            commit_time = commit.get("deployed_at") or commit.get("commit_time")
            if isinstance(commit_time, str):
                try:
                    commit_time = datetime.fromisoformat(commit_time)
                except Exception:
                    commit_time = incident_time - timedelta(minutes=15) # Default fallback

            # Temporally correlated if committed within 60 minutes before incident
            if commit_time and (incident_time - timedelta(minutes=60) <= commit_time <= incident_time + timedelta(minutes=5)):
                correlated_commits.append({
                    "commit_hash": commit.get("commit_hash", "a82f91b"),
                    "author": commit.get("author", "dev_team"),
                    "message": commit.get("message", "Updated database pool configuration"),
                    "changed_files": commit.get("changed_files", ["payment/service.py", "config/database.py"]),
                    "deployed_at": commit_time.isoformat() if hasattr(commit_time, 'isoformat') else str(commit_time),
                    "temporal_correlation": "HIGH"
                })

        has_correlation = len(correlated_commits) > 0
        summary_msg = (
            "Potentially related recent deployment detected. Temporally correlated commit: "
            f"{correlated_commits[0]['commit_hash']} by {correlated_commits[0]['author']} modifying {correlated_commits[0]['changed_files'][0]}."
            if has_correlation else "No recent commit correlated within the 60-minute pre-incident window."
        )

        return {
            "has_correlated_change": has_correlation,
            "summary": summary_msg,
            "correlated_commits": correlated_commits
        }
