import os
import shutil
import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.models.domain import (
    User, Incident, IncidentAttachment, IncidentComment,
    IncidentTimeline, IncidentAnalysis, TestRun, QAValidation,
    KnowledgeBaseItem
)
from app.schemas.domain import (
    IncidentCreate, IncidentDetailResponse, CommentCreate,
    IncidentAssignUpdate, FixDecisionRequest, TestRunRequest,
    QAValidationRequest
)
from app.api.deps import get_current_user, require_roles
from app.services.sanitizer import mask_sensitive_data
from app.services.log_analyzer import LogAnalyzer
from app.services.stacktrace_analyzer import StackTraceAnalyzer
from app.services.severity_engine import SeverityEngine
from app.services.ai_diagnosis_engine import AIDiagnosisEngine
from app.services.test_runner import TestEngineRunner
from app.services.knowledge_base_engine import KnowledgeBaseEngine
from app.services.sla_engine import SLAEngine
from app.services.audit_engine import AuditEngine

router = APIRouter()

VALID_STATUS_TRANSITIONS = {
    "NEW": ["TRIAGED", "CANCELLED"],
    "TRIAGED": ["ASSIGNED", "INVESTIGATING", "CANCELLED"],
    "ASSIGNED": ["INVESTIGATING", "BLOCKED", "CANCELLED"],
    "INVESTIGATING": ["ROOT_CAUSE_IDENTIFIED", "WAITING_FOR_CLIENT", "BLOCKED"],
    "ROOT_CAUSE_IDENTIFIED": ["FIX_IN_PROGRESS", "BLOCKED"],
    "FIX_IN_PROGRESS": ["READY_FOR_TESTING"],
    "READY_FOR_TESTING": ["TESTING"],
    "TESTING": ["RESOLVED", "FIX_IN_PROGRESS"], # Pass -> RESOLVED, Fail -> FIX_IN_PROGRESS
    "RESOLVED": ["CLOSED", "REOPENED"],
    "REOPENED": ["INVESTIGATING", "ASSIGNED"],
    "CLOSED": ["REOPENED"],
    "WAITING_FOR_CLIENT": ["INVESTIGATING", "RESOLVED"],
    "BLOCKED": ["INVESTIGATING"]
}

@router.get("", response_model=List[dict])
def list_incidents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    status_filter: Optional[str] = None
):
    query = db.query(Incident)

    # RBAC filtering: CLIENT can only view own reported incidents
    if current_user.role == "CLIENT":
        query = query.filter(Incident.reported_by_id == current_user.id)
    elif current_user.role == "DEVELOPER":
        query = query.filter(
            (Incident.assigned_developer_id == current_user.id) | 
            (Incident.assigned_developer_id == None) |
            (Incident.status.in_(["TRIAGED", "ASSIGNED", "INVESTIGATING", "ROOT_CAUSE_IDENTIFIED", "FIX_IN_PROGRESS", "READY_FOR_TESTING"]))
        )
    elif current_user.role == "QA_ENGINEER":
        query = query.filter(
            (Incident.assigned_qa_id == current_user.id) | 
            (Incident.assigned_qa_id == None) |
            (Incident.status.in_(["READY_FOR_TESTING", "TESTING", "RESOLVED"]))
        )

    if status_filter:
        query = query.filter(Incident.status == status_filter.upper())

    incidents = query.order_by(Incident.created_at.desc()).all()

    result = []
    for inc in incidents:
        sla_info = SLAEngine.evaluate_sla_status(inc.severity, inc.created_at, inc.resolved_at)
        result.append({
            "id": inc.id,
            "incident_number": inc.incident_number,
            "title": inc.title,
            "description": inc.description,
            "environment": inc.environment,
            "category": inc.category,
            "severity": inc.severity,
            "priority": inc.priority,
            "status": inc.status,
            "client_confirmed": inc.client_confirmed,
            "created_at": inc.created_at.isoformat(),
            "updated_at": inc.updated_at.isoformat(),
            "sla": sla_info
        })
    return result

@router.post("", status_code=status.HTTP_201_CREATED)
def create_incident(
    data: IncidentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Auto-generate incident number (e.g. INC-1005)
    last_inc = db.query(Incident).order_by(Incident.id.desc()).first()
    next_num = 1001 if not last_inc else last_inc.id + 1001
    inc_number = f"INC-{next_num}"

    # Calculate recommended severity if default
    rec_sev, rec_prio = SeverityEngine.evaluate(
        data.title, data.description, data.category, data.environment, data.error_message or ""
    )

    incident = Incident(
        incident_number=inc_number,
        title=data.title,
        description=data.description,
        project_id=data.project_id,
        application_id=data.application_id,
        service_id=data.service_id,
        environment=data.environment,
        category=data.category,
        severity=data.severity if data.severity != "MEDIUM" else rec_sev,
        priority=data.priority if data.priority != "P3" else rec_prio,
        status="NEW",
        affected_url=data.affected_url,
        api_endpoint=data.api_endpoint,
        error_message=data.error_message,
        expected_behaviour=data.expected_behaviour,
        actual_behaviour=data.actual_behaviour,
        steps_to_reproduce=data.steps_to_reproduce,
        app_version=data.app_version,
        deployment_version=data.deployment_version,
        browser=data.browser,
        os=data.os,
        reported_by_id=current_user.id,
        created_at=datetime.datetime.utcnow(),
        updated_at=datetime.datetime.utcnow()
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)

    # Record Timeline Event
    t_event = IncidentTimeline(
        incident_id=incident.id,
        event_type="INCIDENT_CREATED",
        description=f"Incident {inc_number} created by {current_user.full_name}",
        actor_id=current_user.id,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(t_event)

    # Record Audit Log
    AuditEngine.log_event(
        db,
        action="INCIDENT_CREATED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"Created incident {inc_number}: {incident.title}"
    )

    return {"id": incident.id, "incident_number": incident.incident_number, "status": incident.status}

@router.get("/{id}")
def get_incident_detail(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    # Client cannot access other clients' incidents
    if current_user.role == "CLIENT" and incident.reported_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    # Attachments
    attachments = []
    for att in incident.attachments:
        attachments.append({
            "id": att.id,
            "file_name": att.file_name,
            "file_type": att.file_type,
            "file_size": att.file_size,
            "has_secrets_masked": att.has_secrets_masked,
            "masked_content": att.masked_content,
            "created_at": att.created_at.isoformat()
        })

    # Comments (Filter internal notes from CLIENT)
    comments = []
    for c in incident.comments:
        if current_user.role == "CLIENT" and c.is_internal:
            continue
        comments.append({
            "id": c.id,
            "user_id": c.user_id,
            "user_name": c.user.full_name if c.user else "User",
            "content": c.content,
            "is_internal": c.is_internal,
            "created_at": c.created_at.isoformat()
        })

    # Timeline
    timeline = []
    for t in incident.timeline:
        timeline.append({
            "id": t.id,
            "event_type": t.event_type,
            "description": t.description,
            "actor_name": t.actor.full_name if t.actor else "System",
            "timestamp": t.timestamp.isoformat()
        })

    # Analysis (CLIENT gets sanitized view, internal team gets full diagnosis)
    analysis = None
    if incident.analysis:
        an = incident.analysis
        analysis = {
            "id": an.id,
            "category": an.category,
            "severity_recommendation": an.severity_recommendation,
            "affected_service": an.affected_service,
            "affected_file": an.affected_file if current_user.role != "CLIENT" else "Hidden",
            "probable_root_cause": an.probable_root_cause if current_user.role != "CLIENT" else "Under technical analysis",
            "evidence_summary": an.evidence_summary,
            "confidence": an.confidence,
            "investigation_steps": an.investigation_steps if current_user.role != "CLIENT" else [],
            "recommended_fix": an.recommended_fix if current_user.role != "CLIENT" else "Fix in progress",
            "suggested_patch_before": an.suggested_patch_before if current_user.role != "CLIENT" else None,
            "suggested_patch_after": an.suggested_patch_after if current_user.role != "CLIENT" else None,
            "patch_explanation": an.patch_explanation if current_user.role != "CLIENT" else None,
            "developer_approved": an.developer_approved,
            "created_at": an.created_at.isoformat()
        }

    # Test Runs
    test_runs = []
    for tr in incident.test_runs:
        test_runs.append({
            "id": tr.id,
            "test_type": tr.test_type,
            "suite_name": tr.suite_name,
            "status": tr.status,
            "total_tests": tr.total_tests,
            "passed_tests": tr.passed_tests,
            "failed_tests": tr.failed_tests,
            "duration_ms": tr.duration_ms,
            "output_log": tr.output_log,
            "created_at": tr.created_at.isoformat()
        })

    # QA Validations
    qa_validations = []
    for qv in incident.qa_validations:
        qa_validations.append({
            "id": qv.id,
            "status": qv.status,
            "feedback": qv.feedback,
            "reviewer_name": qv.reviewer.full_name if qv.reviewer else "QA",
            "created_at": qv.created_at.isoformat()
        })

    sla_info = SLAEngine.evaluate_sla_status(incident.severity, incident.created_at, incident.resolved_at)

    return {
        "id": incident.id,
        "incident_number": incident.incident_number,
        "title": incident.title,
        "description": incident.description,
        "environment": incident.environment,
        "category": incident.category,
        "severity": incident.severity,
        "priority": incident.priority,
        "status": incident.status,
        "affected_url": incident.affected_url,
        "api_endpoint": incident.api_endpoint,
        "error_message": incident.error_message,
        "expected_behaviour": incident.expected_behaviour,
        "actual_behaviour": incident.actual_behaviour,
        "steps_to_reproduce": incident.steps_to_reproduce,
        "app_version": incident.app_version,
        "deployment_version": incident.deployment_version,
        "browser": incident.browser,
        "os": incident.os,
        "first_observed_at": incident.first_observed_at.isoformat() if incident.first_observed_at else None,
        "reported_by_id": incident.reported_by_id,
        "assigned_developer_id": incident.assigned_developer_id,
        "assigned_qa_id": incident.assigned_qa_id,
        "client_confirmed": incident.client_confirmed,
        "created_at": incident.created_at.isoformat(),
        "updated_at": incident.updated_at.isoformat(),
        "resolved_at": incident.resolved_at.isoformat() if incident.resolved_at else None,
        "closed_at": incident.closed_at.isoformat() if incident.closed_at else None,
        "attachments": attachments,
        "comments": comments,
        "timeline": timeline,
        "analysis": analysis,
        "test_runs": test_runs,
        "qa_validations": qa_validations,
        "sla": sla_info
    }

@router.post("/{id}/attachments")
async def upload_attachment(
    id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    content_bytes = await file.read()
    content_text = ""
    try:
        content_text = content_bytes.decode("utf-8", errors="ignore")
    except Exception:
        content_text = "[Binary File]"

    # Mask sensitive data
    masked_text, has_secrets = mask_sensitive_data(content_text)

    save_filename = f"{incident.incident_number}_{int(datetime.datetime.utcnow().timestamp())}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, save_filename)
    with open(file_path, "wb") as f:
        f.write(masked_text.encode("utf-8") if content_text != "[Binary File]" else content_bytes)

    attachment = IncidentAttachment(
        incident_id=incident.id,
        file_name=file.filename,
        file_path=file_path,
        file_type=file.content_type or "text/plain",
        file_size=len(content_bytes),
        masked_content=masked_text if len(masked_text) < 50000 else masked_text[:50000] + "\n[Truncated]",
        has_secrets_masked=has_secrets,
        uploaded_by_id=current_user.id
    )
    db.add(attachment)

    # Record Timeline Event
    t_event = IncidentTimeline(
        incident_id=incident.id,
        event_type="EVIDENCE_UPLOADED",
        description=f"Attachment '{file.filename}' uploaded by {current_user.full_name}" + (" (Sensitive data masked)" if has_secrets else ""),
        actor_id=current_user.id
    )
    db.add(t_event)

    # Record Audit Log
    AuditEngine.log_event(
        db,
        action="EVIDENCE_UPLOADED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"Uploaded evidence file {file.filename}"
    )

    db.commit()
    return {"id": attachment.id, "file_name": file.filename, "has_secrets_masked": has_secrets}

@router.post("/{id}/triage")
def triage_incident(
    id: int,
    severity: str = Form(...),
    priority: str = Form(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ADMIN", "SYSTEM_ADMIN"]))
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    incident.severity = severity.upper()
    incident.priority = priority.upper()
    incident.status = "TRIAGED"
    incident.updated_at = datetime.datetime.utcnow()

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="TRIAGED",
        description=f"Triaged by Admin {current_user.full_name}. Severity: {incident.severity}, Priority: {incident.priority}",
        actor_id=current_user.id
    ))

    AuditEngine.log_event(
        db,
        action="INCIDENT_TRIAGED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"Triaged to {incident.severity} / {incident.priority}"
    )

    db.commit()
    return {"status": incident.status, "severity": incident.severity, "priority": incident.priority}

@router.post("/{id}/assign")
def assign_incident(
    id: int,
    assign_req: IncidentAssignUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ADMIN", "SYSTEM_ADMIN"]))
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    if assign_req.developer_id:
        incident.assigned_developer_id = assign_req.developer_id
    if assign_req.qa_id:
        incident.assigned_qa_id = assign_req.qa_id

    incident.status = "ASSIGNED"
    incident.updated_at = datetime.datetime.utcnow()

    dev_user = db.query(User).filter(User.id == assign_req.developer_id).first() if assign_req.developer_id else None
    qa_user = db.query(User).filter(User.id == assign_req.qa_id).first() if assign_req.qa_id else None

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="INCIDENT_ASSIGNED",
        description=f"Assigned Developer: {dev_user.full_name if dev_user else 'Unassigned'}, QA: {qa_user.full_name if qa_user else 'Unassigned'}",
        actor_id=current_user.id
    ))

    AuditEngine.log_event(
        db,
        action="INCIDENT_ASSIGNED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"Assigned to Developer {dev_user.email if dev_user else 'None'}"
    )

    db.commit()
    return {"status": incident.status}

@router.post("/{id}/analyze")
def trigger_ai_analysis(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["DEVELOPER", "ADMIN", "SYSTEM_ADMIN"]))
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    incident.status = "INVESTIGATING"
    incident.updated_at = datetime.datetime.utcnow()

    # Collect logs and stack traces from attachments or error_message field
    logs_combined = incident.error_message or ""
    stacktrace_combined = ""

    for att in incident.attachments:
        if att.masked_content:
            if "stack" in att.file_name.lower() or "trace" in att.file_name.lower():
                stacktrace_combined += "\n" + att.masked_content
            else:
                logs_combined += "\n" + att.masked_content

    # Run AI Diagnosis Engine
    diag_result = AIDiagnosisEngine.run_diagnosis(
        title=incident.title,
        description=incident.description,
        category=incident.category,
        severity=incident.severity,
        service_name="Payment API" if "payment" in incident.title.lower() else "Core API Service",
        log_text=logs_combined,
        stacktrace_text=stacktrace_combined
    )

    # Save or update analysis
    existing_an = db.query(IncidentAnalysis).filter(IncidentAnalysis.incident_id == incident.id).first()
    if existing_an:
        existing_an.category = diag_result["category"]
        existing_an.severity_recommendation = diag_result["severity_recommendation"]
        existing_an.affected_service = diag_result["affected_service"]
        existing_an.affected_file = diag_result["affected_file"]
        existing_an.probable_root_cause = diag_result["probable_root_cause"]
        existing_an.evidence_summary = diag_result["evidence_summary"]
        existing_an.confidence = diag_result["confidence"]
        existing_an.investigation_steps = diag_result["investigation_steps"]
        existing_an.recommended_fix = diag_result["recommended_fix"]
        existing_an.suggested_patch_before = diag_result["suggested_patch_before"]
        existing_an.suggested_patch_after = diag_result["suggested_patch_after"]
        existing_an.patch_explanation = diag_result["patch_explanation"]
    else:
        an = IncidentAnalysis(
            incident_id=incident.id,
            category=diag_result["category"],
            severity_recommendation=diag_result["severity_recommendation"],
            affected_service=diag_result["affected_service"],
            affected_file=diag_result["affected_file"],
            probable_root_cause=diag_result["probable_root_cause"],
            evidence_summary=diag_result["evidence_summary"],
            confidence=diag_result["confidence"],
            investigation_steps=diag_result["investigation_steps"],
            recommended_fix=diag_result["recommended_fix"],
            suggested_patch_before=diag_result["suggested_patch_before"],
            suggested_patch_after=diag_result["suggested_patch_after"],
            patch_explanation=diag_result["patch_explanation"]
        )
        db.add(an)

    incident.status = "ROOT_CAUSE_IDENTIFIED"

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="AI_ANALYSIS_COMPLETED",
        description=f"AI Diagnosis completed. Probable root cause: {diag_result['probable_root_cause'][:100]}... (Confidence: {diag_result['confidence']})",
        actor_id=current_user.id
    ))

    AuditEngine.log_event(
        db,
        action="AI_ANALYSIS_COMPLETED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"AI Analysis generated root cause & fix recommendation (Confidence: {diag_result['confidence']})"
    )

    db.commit()
    return diag_result

@router.post("/{id}/fix-decision")
def review_fix_recommendation(
    id: int,
    req: FixDecisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["DEVELOPER", "ADMIN", "SYSTEM_ADMIN"]))
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    analysis = db.query(IncidentAnalysis).filter(IncidentAnalysis.incident_id == id).first()
    if not incident or not analysis:
        raise HTTPException(status_code=404, detail="Incident or analysis record not found")

    analysis.developer_approved = req.approved
    analysis.developer_notes = req.notes

    if req.approved:
        incident.status = "FIX_IN_PROGRESS"
        event_desc = f"Developer {current_user.full_name} APPROVED fix recommendation and implemented approved patch."
    else:
        incident.status = "INVESTIGATING"
        event_desc = f"Developer {current_user.full_name} REJECTED fix recommendation. Notes: {req.notes or 'None'}"

    incident.updated_at = datetime.datetime.utcnow()

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="PATCH_REVIEWED",
        description=event_desc,
        actor_id=current_user.id
    ))

    AuditEngine.log_event(
        db,
        action="PATCH_REVIEWED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"Developer {'APPROVED' if req.approved else 'REJECTED'} patch"
    )

    db.commit()
    return {"status": incident.status, "developer_approved": req.approved}

@router.post("/{id}/test")
def run_test_engine(
    id: int,
    req: TestRunRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["DEVELOPER", "QA_ENGINEER", "ADMIN", "SYSTEM_ADMIN"]))
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    # Run internal Test Engine (pytest integration)
    test_result = TestEngineRunner.execute_test_suite(incident.id, req.test_type)

    test_run = TestRun(
        incident_id=incident.id,
        test_type=test_result["test_type"],
        suite_name=test_result["suite_name"],
        status=test_result["status"],
        total_tests=test_result["total_tests"],
        passed_tests=test_result["passed_tests"],
        failed_tests=test_result["failed_tests"],
        skipped_tests=test_result["skipped_tests"],
        duration_ms=test_result["duration_ms"],
        output_log=test_result["output_log"],
        executed_by_id=current_user.id
    )
    db.add(test_run)

    if test_result["status"] == "PASSED":
        incident.status = "READY_FOR_TESTING"
        timeline_msg = f"Test Engine [{req.test_type}] PASSED ({test_result['passed_tests']} tests). Advanced incident to READY_FOR_TESTING."
    else:
        incident.status = "FIX_IN_PROGRESS"
        timeline_msg = f"Test Engine [{req.test_type}] FAILED ({test_result['failed_tests']} failed). Returned incident to DEVELOPER."

    incident.updated_at = datetime.datetime.utcnow()

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="TEST_RUN_COMPLETED",
        description=timeline_msg,
        actor_id=current_user.id
    ))

    AuditEngine.log_event(
        db,
        action="TEST_COMPLETED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"Test Suite {req.test_type} executed: {test_result['status']}"
    )

    db.commit()
    return test_result

@router.post("/{id}/qa-validate")
def qa_validate_fix(
    id: int,
    req: QAValidationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["QA_ENGINEER", "ADMIN", "SYSTEM_ADMIN"]))
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    qa_record = QAValidation(
        incident_id=incident.id,
        status="APPROVED" if req.approved else "REJECTED",
        feedback=req.feedback,
        reviewed_by_id=current_user.id
    )
    db.add(qa_record)

    if req.approved:
        incident.status = "RESOLVED"
        incident.resolved_at = datetime.datetime.utcnow()
        timeline_msg = f"QA Validation APPROVED by {current_user.full_name}. Resolution notification sent to Client."
    else:
        incident.status = "FIX_IN_PROGRESS"
        timeline_msg = f"QA Validation REJECTED by {current_user.full_name}. Feedback: {req.feedback}. Returned incident to DEVELOPER."

    incident.updated_at = datetime.datetime.utcnow()

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="QA_APPROVED" if req.approved else "QA_REJECTED",
        description=timeline_msg,
        actor_id=current_user.id
    ))

    AuditEngine.log_event(
        db,
        action="QA_APPROVED" if req.approved else "QA_REJECTED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"QA {'Approved' if req.approved else 'Rejected'} fix: {req.feedback}"
    )

    db.commit()
    return {"status": incident.status, "approved": req.approved}

@router.post("/{id}/confirm-resolution")
def client_confirm_resolution(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    if current_user.role == "CLIENT" and incident.reported_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    incident.client_confirmed = True
    incident.status = "CLOSED"
    incident.closed_at = datetime.datetime.utcnow()
    incident.updated_at = datetime.datetime.utcnow()

    # Store in Knowledge Base
    analysis = db.query(IncidentAnalysis).filter(IncidentAnalysis.incident_id == incident.id).first()
    kb_item = KnowledgeBaseItem(
        incident_number=incident.incident_number,
        title=incident.title,
        category=incident.category,
        symptoms=incident.description,
        root_cause=analysis.probable_root_cause if analysis else "Resolved issue",
        resolution=analysis.recommended_fix if analysis else "Resolved issue",
        code_patch=analysis.suggested_patch_after if analysis else None,
        affected_service=analysis.affected_service if analysis else "Payment API",
        resolution_time_minutes=int((incident.closed_at - incident.created_at).total_seconds() / 60)
    )
    db.add(kb_item)

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="CLIENT_CONFIRMED",
        description=f"Client {current_user.full_name} confirmed resolution. Incident CLOSED and cataloged in Knowledge Base.",
        actor_id=current_user.id
    ))

    AuditEngine.log_event(
        db,
        action="INCIDENT_CLOSED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"Client confirmed resolution. Incident {incident.incident_number} CLOSED."
    )

    db.commit()
    return {"status": incident.status, "client_confirmed": True}

@router.post("/{id}/reopen")
def client_reopen_incident(
    id: int,
    reason: str = Form("Issue re-occurred in production"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    incident.status = "REOPENED"
    incident.client_confirmed = False
    incident.updated_at = datetime.datetime.utcnow()

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="INCIDENT_REOPENED",
        description=f"Client {current_user.full_name} REOPENED incident. Reason: {reason}",
        actor_id=current_user.id
    ))

    AuditEngine.log_event(
        db,
        action="INCIDENT_REOPENED",
        user_id=current_user.id,
        user_email=current_user.email,
        target_type="INCIDENT",
        target_id=str(incident.id),
        details=f"Reopened incident {incident.incident_number}: {reason}"
    )

    db.commit()
    return {"status": incident.status}

@router.post("/{id}/comments")
def add_comment(
    id: int,
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    incident = db.query(Incident).filter(Incident.id == id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    # CLIENT cannot write internal developer comments
    is_int = comment_data.is_internal if current_user.role != "CLIENT" else False

    comment = IncidentComment(
        incident_id=incident.id,
        user_id=current_user.id,
        content=comment_data.content,
        is_internal=is_int,
        created_at=datetime.datetime.utcnow()
    )
    db.add(comment)

    db.add(IncidentTimeline(
        incident_id=incident.id,
        event_type="COMMENT_ADDED",
        description=f"Comment added by {current_user.full_name}" + (" (Internal Note)" if is_int else ""),
        actor_id=current_user.id
    ))

    db.commit()
    return {"id": comment.id, "content": comment.content}
