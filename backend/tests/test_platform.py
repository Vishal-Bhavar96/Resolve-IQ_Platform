import os
import sys
import pytest
from fastapi.testclient import TestClient

# Add backend root to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app
from app.seed import seed_database
from app.services.sanitizer import mask_sensitive_data
from app.services.log_analyzer import LogAnalyzer
from app.services.stacktrace_analyzer import StackTraceAnalyzer
from app.services.severity_engine import SeverityEngine
from app.services.ai_diagnosis_engine import AIDiagnosisEngine

@pytest.fixture(autouse=True)
def setup_db():
    seed_database()

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["platform"] == "ResolveIQ Platform"
    assert data["status"] == "OPERATIONAL"

def test_sensitive_data_sanitizer():
    raw_text = "DB_PASS: Secret123Password! and API_KEY: ak_live_998877"
    masked, secrets_found = mask_sensitive_data(raw_text)
    assert secrets_found is True
    assert "Secret123Password!" not in masked
    assert "[REDACTED_SECRET]" in masked or "[REDACTED_KEY]" in masked

def test_log_analyzer():
    logs = (
        "2026-08-12 10:30:00 [ERROR] Database connection timeout\n"
        "2026-08-12 10:30:01 [ERROR] Database connection timeout\n"
        "2026-08-12 10:30:02 [CRITICAL] Payment processing failure"
    )
    result = LogAnalyzer.parse_log(logs)
    assert result["total_lines"] == 3
    assert result["log_levels"]["ERROR"] == 2
    assert result["log_levels"]["CRITICAL"] == 1
    assert len(result["grouped_errors"]) > 0

def test_stacktrace_analyzer():
    stack = (
        'Traceback (most recent call last):\n'
        '  File "payment/service.py", line 142, in process_payment\n'
        '    db = get_db_connection()\n'
        'sqlalchemy.exc.TimeoutError: Connection pool exhausted'
    )
    result = StackTraceAnalyzer.parse_stacktrace(stack)
    assert result["file"] == "payment/service.py"
    assert result["line"] == 142
    assert result["function"] == "process_payment"
    assert result["exception_type"] == "sqlalchemy.exc.TimeoutError"

def test_severity_engine():
    sev, prio = SeverityEngine.evaluate("Payment API Failure", "Customers cannot checkout", "API Failure", "Production")
    assert sev == "CRITICAL"
    assert prio == "P1"

def test_ai_diagnosis_insufficient_evidence():
    diag = AIDiagnosisEngine.run_diagnosis("Minor UI glitch", "Button misaligned", "Frontend Issue", "LOW", "Web App")
    assert diag["confidence"] == "INSUFFICIENT_EVIDENCE"
    assert "Additional evidence required" in diag["recommended_fix"] or "INSUFFICIENT EVIDENCE" in diag["probable_root_cause"]

def test_auth_login_and_incidents():
    # Login as Admin
    login_res = client.post("/api/auth/login", json={"email": "admin@resolveiq.io", "password": "Admin123!"})
    assert login_res.status_code == 200
    token_data = login_res.json()
    assert token_data["role"] == "ADMIN"
    token = token_data["access_token"]

    # List Incidents
    headers = {"Authorization": f"Bearer {token}"}
    inc_res = client.get("/api/incidents", headers=headers)
    assert inc_res.status_code == 200
    inc_list = inc_res.json()
    assert len(inc_list) > 0
    assert inc_list[0]["incident_number"] == "INC-1001"
