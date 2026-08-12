import datetime
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, EmailStr, ConfigDict

# Auth Schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: int
    full_name: str
    email: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str = "CLIENT"
    department: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    department: Optional[str] = None
    is_active: bool
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# Incident Schemas
class IncidentCreate(BaseModel):
    title: str
    description: str
    project_id: Optional[int] = None
    application_id: Optional[int] = None
    service_id: Optional[int] = None
    environment: str = "Production"
    category: str = "Application Bug"
    severity: str = "MEDIUM"
    priority: str = "P3"
    affected_url: Optional[str] = None
    api_endpoint: Optional[str] = None
    error_message: Optional[str] = None
    expected_behaviour: Optional[str] = None
    actual_behaviour: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    app_version: Optional[str] = None
    deployment_version: Optional[str] = None
    browser: Optional[str] = None
    os: Optional[str] = None

class IncidentStatusUpdate(BaseModel):
    status: str
    comment: Optional[str] = None

class IncidentAssignUpdate(BaseModel):
    developer_id: Optional[int] = None
    qa_id: Optional[int] = None

class CommentCreate(BaseModel):
    content: str
    is_internal: bool = False

class AttachmentResponse(BaseModel):
    id: int
    file_name: str
    file_type: str
    file_size: int
    has_secrets_masked: bool
    masked_content: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class TimelineResponse(BaseModel):
    id: int
    event_type: str
    description: str
    actor_id: Optional[int] = None
    actor_name: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None
    timestamp: datetime.datetime

class IncidentAnalysisResponse(BaseModel):
    id: int
    incident_id: int
    category: str
    severity_recommendation: str
    affected_service: str
    affected_file: Optional[str] = None
    probable_root_cause: str
    evidence_summary: str
    confidence: str
    investigation_steps: Optional[List[str]] = None
    recommended_fix: str
    suggested_patch_before: Optional[str] = None
    suggested_patch_after: Optional[str] = None
    patch_explanation: Optional[str] = None
    developer_approved: Optional[bool] = None
    developer_notes: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class FixDecisionRequest(BaseModel):
    approved: bool # True = Accept, False = Reject
    notes: Optional[str] = None

class TestRunRequest(BaseModel):
    test_type: str = "REGRESSION" # UNIT, INTEGRATION, API, REGRESSION

class QAValidationRequest(BaseModel):
    approved: bool
    feedback: str

class IncidentDetailResponse(BaseModel):
    id: int
    incident_number: str
    title: str
    description: str
    project_id: Optional[int] = None
    application_id: Optional[int] = None
    service_id: Optional[int] = None
    environment: str
    category: str
    severity: str
    priority: str
    status: str
    affected_url: Optional[str] = None
    api_endpoint: Optional[str] = None
    error_message: Optional[str] = None
    expected_behaviour: Optional[str] = None
    actual_behaviour: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    app_version: Optional[str] = None
    deployment_version: Optional[str] = None
    browser: Optional[str] = None
    os: Optional[str] = None
    first_observed_at: datetime.datetime
    reported_by_id: int
    assigned_developer_id: Optional[int] = None
    assigned_qa_id: Optional[int] = None
    client_confirmed: bool
    is_sla_breached: bool
    created_at: datetime.datetime
    updated_at: datetime.datetime
    resolved_at: Optional[datetime.datetime] = None
    closed_at: Optional[datetime.datetime] = None

    attachments: List[AttachmentResponse] = []
    analysis: Optional[IncidentAnalysisResponse] = None

    model_config = ConfigDict(from_attributes=True)
