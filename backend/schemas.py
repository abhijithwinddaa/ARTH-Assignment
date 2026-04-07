from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ─── Employee Schemas ──────────────────────────────────
class EmployeeCreate(BaseModel):
    name: str
    email: str
    department: str
    role: str
    skill_tags: str = ""
    availability: str = "Available"


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    department: Optional[str] = None
    role: Optional[str] = None
    skill_tags: Optional[str] = None
    availability: Optional[str] = None
    is_active: Optional[bool] = None


class EmployeeResponse(BaseModel):
    id: int
    name: str
    email: str
    department: str
    role: str
    skill_tags: str
    avg_resolution_time: float
    current_ticket_load: int
    availability: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ─── Ticket Schemas ────────────────────────────────────
class TicketCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10)
    submitted_by: str = Field(..., min_length=2)
    submitted_email: str = ""


class TicketUpdateStatus(BaseModel):
    status: str
    assigned_to: Optional[int] = None


class TicketFeedback(BaseModel):
    helpful: bool


class NoteCreate(BaseModel):
    content: str = Field(..., min_length=1)
    author: str = Field(..., min_length=1)
    is_internal: bool = True


class AIAnalysis(BaseModel):
    category: str
    ai_summary: str
    severity: str
    resolution_path: str
    sentiment: str
    suggested_department: str
    suggested_employee: Optional[str] = None
    confidence_score: float
    estimated_resolution_time: str
    auto_response: Optional[str] = None


class TimelineResponse(BaseModel):
    id: int
    ticket_id: int
    action: str
    details: str
    performed_by: str
    created_at: datetime

    class Config:
        from_attributes = True


class NoteResponse(BaseModel):
    id: int
    ticket_id: int
    content: str
    author: str
    is_internal: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TicketResponse(BaseModel):
    id: int
    title: str
    description: str
    submitted_by: str
    submitted_email: str
    category: str
    ai_summary: str
    severity: str
    resolution_path: str
    sentiment: str
    suggested_department: str
    confidence_score: float
    estimated_resolution_time: str
    auto_response: str
    auto_resolve_helpful: Optional[bool]
    status: str
    assigned_to: Optional[int]
    department: str
    created_at: datetime
    updated_at: datetime
    assigned_at: Optional[datetime]
    resolved_at: Optional[datetime]
    is_escalated: bool
    assignee: Optional[EmployeeResponse] = None
    timeline: List[TimelineResponse] = []
    notes: List[NoteResponse] = []

    class Config:
        from_attributes = True


# ─── Analytics Schemas ─────────────────────────────────
class AnalyticsOverview(BaseModel):
    total_tickets: int
    open_tickets: int
    resolved_tickets: int
    auto_resolved_tickets: int
    escalated_tickets: int
    auto_resolution_success_rate: float
    avg_resolution_time_hours: float


class DepartmentLoad(BaseModel):
    department: str
    count: int


class CategoryCount(BaseModel):
    category: str
    count: int
