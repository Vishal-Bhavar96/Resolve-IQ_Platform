import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Float, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, nullable=False, default="CLIENT") # CLIENT, ADMIN, DEVELOPER, QA_ENGINEER, SYSTEM_ADMIN
    department = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    key = Column(String, nullable=False, unique=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    applications = relationship("Application", back_populates="project")

class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)
    repository_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    project = relationship("Project", back_populates="applications")
    services = relationship("Service", back_populates="application")

class Service(Base):
    __tablename__ = "services"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=False)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False, default="Backend")
    sla_policy_id = Column(Integer, ForeignKey("sla_policies.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    application = relationship("Application", back_populates="services")

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    incident_number = Column(String, unique=True, index=True, nullable=False) # e.g. INC-1001
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=True)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=True)
    environment = Column(String, nullable=False, default="Production") # Production, Staging, Development, Testing
    category = Column(String, nullable=False, default="Application Bug")
    severity = Column(String, nullable=False, default="MEDIUM") # LOW, MEDIUM, HIGH, CRITICAL
    priority = Column(String, nullable=False, default="P3") # P1, P2, P3, P4
    status = Column(String, nullable=False, default="NEW") 
    # NEW -> TRIAGED -> ASSIGNED -> INVESTIGATING -> ROOT_CAUSE_IDENTIFIED -> FIX_IN_PROGRESS -> READY_FOR_TESTING -> TESTING -> RESOLVED -> CLOSED
    # WAITING_FOR_CLIENT, BLOCKED, REOPENED, CANCELLED

    affected_url = Column(String, nullable=True)
    api_endpoint = Column(String, nullable=True)
    error_message = Column(Text, nullable=True)
    expected_behaviour = Column(Text, nullable=True)
    actual_behaviour = Column(Text, nullable=True)
    steps_to_reproduce = Column(Text, nullable=True)
    app_version = Column(String, nullable=True)
    deployment_version = Column(String, nullable=True)
    browser = Column(String, nullable=True)
    os = Column(String, nullable=True)
    first_observed_at = Column(DateTime, default=datetime.datetime.utcnow)

    reported_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_developer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    assigned_qa_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    client_confirmed = Column(Boolean, default=False)
    sla_due_at = Column(DateTime, nullable=True)
    is_sla_breached = Column(Boolean, default=False)

    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)
    closed_at = Column(DateTime, nullable=True)

    # Relationships
    attachments = relationship("IncidentAttachment", back_populates="incident")
    comments = relationship("IncidentComment", back_populates="incident")
    timeline = relationship("IncidentTimeline", back_populates="incident")
    analysis = relationship("IncidentAnalysis", back_populates="incident", uselist=False)
    test_runs = relationship("TestRun", back_populates="incident")
    qa_validations = relationship("QAValidation", back_populates="incident")

class IncidentAttachment(Base):
    __tablename__ = "incident_attachments"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    file_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_type = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False)
    masked_content = Column(Text, nullable=True)
    has_secrets_masked = Column(Boolean, default=False)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    incident = relationship("Incident", back_populates="attachments")

class IncidentComment(Base):
    __tablename__ = "incident_comments"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    is_internal = Column(Boolean, default=False) # True = developer/admin notes hidden from client
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    incident = relationship("Incident", back_populates="comments")
    user = relationship("User")

class IncidentTimeline(Base):
    __tablename__ = "incident_timeline"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    event_type = Column(String, nullable=False) # INCIDENT_CREATED, TRIAGED, ASSIGNED, LOGS_ANALYZED, etc.
    description = Column(String, nullable=False)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    metadata_json = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    incident = relationship("Incident", back_populates="timeline")
    actor = relationship("User")

class IncidentAnalysis(Base):
    __tablename__ = "incident_analysis"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False, unique=True)
    category = Column(String, nullable=False)
    severity_recommendation = Column(String, nullable=False)
    affected_service = Column(String, nullable=False)
    affected_file = Column(String, nullable=True)
    probable_root_cause = Column(Text, nullable=False)
    evidence_summary = Column(Text, nullable=False)
    confidence = Column(String, nullable=False, default="PROBABLE") # CONFIRMED, PROBABLE, POSSIBLE, UNKNOWN, INSUFFICIENT_EVIDENCE
    investigation_steps = Column(JSON, nullable=True)
    recommended_fix = Column(Text, nullable=False)
    suggested_patch_before = Column(Text, nullable=True)
    suggested_patch_after = Column(Text, nullable=True)
    patch_explanation = Column(Text, nullable=True)
    developer_approved = Column(Boolean, nullable=True) # None=Pending, True=Approved, False=Rejected
    developer_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    incident = relationship("Incident", back_populates="analysis")

class RecentChange(Base):
    __tablename__ = "recent_changes"

    id = Column(Integer, primary_key=True, index=True)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=True)
    service_name = Column(String, nullable=False)
    commit_hash = Column(String, nullable=False)
    author = Column(String, nullable=False)
    message = Column(String, nullable=False)
    changed_files = Column(JSON, nullable=False) # list of file paths
    diff_snippet = Column(Text, nullable=True)
    deployed_at = Column(DateTime, default=datetime.datetime.utcnow)

class TestRun(Base):
    __tablename__ = "test_runs"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    test_type = Column(String, nullable=False) # UNIT, INTEGRATION, API, REGRESSION
    suite_name = Column(String, nullable=False, default="pytest_suite")
    status = Column(String, nullable=False) # PASSED, FAILED, RUNNING
    total_tests = Column(Integer, default=0)
    passed_tests = Column(Integer, default=0)
    failed_tests = Column(Integer, default=0)
    skipped_tests = Column(Integer, default=0)
    duration_ms = Column(Integer, default=0)
    output_log = Column(Text, nullable=True)
    executed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    incident = relationship("Incident", back_populates="test_runs")

class QAValidation(Base):
    __tablename__ = "qa_validations"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    status = Column(String, nullable=False) # APPROVED, REJECTED
    feedback = Column(Text, nullable=False)
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    incident = relationship("Incident", back_populates="qa_validations")
    reviewer = relationship("User")

class SLAPolicy(Base):
    __tablename__ = "sla_policies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    severity = Column(String, nullable=False, unique=True) # LOW, MEDIUM, HIGH, CRITICAL
    response_minutes = Column(Integer, nullable=False)
    resolution_hours = Column(Integer, nullable=False)

class KnowledgeBaseItem(Base):
    __tablename__ = "knowledge_base"

    id = Column(Integer, primary_key=True, index=True)
    incident_number = Column(String, nullable=False)
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)
    symptoms = Column(Text, nullable=False)
    root_cause = Column(Text, nullable=False)
    resolution = Column(Text, nullable=False)
    code_patch = Column(Text, nullable=True)
    affected_service = Column(String, nullable=False)
    resolution_time_minutes = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_email = Column(String, nullable=True)
    action = Column(String, nullable=False) # LOGIN, INCIDENT_CREATED, FIX_RECOMMENDED, etc.
    target_type = Column(String, nullable=True)
    target_id = Column(String, nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
