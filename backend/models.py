from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Float, Boolean, Enum, ForeignKey
)
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import enum

from database import Base


# ─── Enums ─────────────────────────────────────────────
class TicketCategory(str, enum.Enum):
    BILLING = "Billing"
    BUG = "Bug"
    ACCESS = "Access"
    HR = "HR"
    SERVER = "Server"
    DB = "DB"
    FEATURE = "Feature"
    OTHER = "Other"


class Severity(str, enum.Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class TicketStatus(str, enum.Enum):
    NEW = "New"
    ASSIGNED = "Assigned"
    IN_PROGRESS = "In Progress"
    PENDING_INFO = "Pending Info"
    RESOLVED = "Resolved"
    CLOSED = "Closed"


class Sentiment(str, enum.Enum):
    FRUSTRATED = "Frustrated"
    NEUTRAL = "Neutral"
    POLITE = "Polite"


class ResolutionPath(str, enum.Enum):
    AUTO_RESOLVE = "Auto-resolve"
    ASSIGN = "Assign to department"


class AvailabilityStatus(str, enum.Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    ON_LEAVE = "On Leave"


class Department(str, enum.Enum):
    ENGINEERING = "Engineering"
    DEVOPS = "DevOps"
    FINANCE = "Finance"
    HR = "HR"
    IT = "IT"
    PRODUCT = "Product"
    MARKETING = "Marketing"
    LEGAL = "Legal"


# ─── Employee Model ────────────────────────────────────
class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    email = Column(String(150), unique=True, nullable=False)
    department = Column(String(50), nullable=False, index=True)
    role = Column(String(100), nullable=False)
    skill_tags = Column(String(500), default="")  # comma-separated
    avg_resolution_time = Column(Float, default=0.0)  # in hours
    current_ticket_load = Column(Integer, default=0)
    availability = Column(
        String(20), default=AvailabilityStatus.AVAILABLE.value
    )
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    assigned_tickets = relationship(
        "Ticket", back_populates="assignee", foreign_keys="Ticket.assigned_to"
    )


# ─── Ticket Model ──────────────────────────────────────
class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    submitted_by = Column(String(100), nullable=False)
    submitted_email = Column(String(150), default="")

    # AI Analysis Fields
    category = Column(String(50), default="")
    ai_summary = Column(Text, default="")
    severity = Column(String(20), default="Medium")
    resolution_path = Column(String(50), default="")
    sentiment = Column(String(20), default="")
    suggested_department = Column(String(50), default="")
    confidence_score = Column(Float, default=0.0)
    estimated_resolution_time = Column(String(50), default="")

    # Auto-resolution
    auto_response = Column(Text, default="")
    auto_resolve_helpful = Column(Boolean, nullable=True)  # Yes/No feedback

    # Assignment
    status = Column(String(30), default=TicketStatus.NEW.value, index=True)
    assigned_to = Column(Integer, ForeignKey("employees.id"), nullable=True)
    department = Column(String(50), default="")

    # Timestamps
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
    assigned_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    # Escalation
    is_escalated = Column(Boolean, default=False)

    assignee = relationship(
        "Employee", back_populates="assigned_tickets", foreign_keys=[assigned_to]
    )
    timeline = relationship(
        "TicketTimeline", back_populates="ticket", order_by="TicketTimeline.created_at"
    )
    notes = relationship(
        "TicketNote", back_populates="ticket", order_by="TicketNote.created_at"
    )


# ─── Timeline Model ────────────────────────────────────
class TicketTimeline(Base):
    __tablename__ = "ticket_timeline"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=False, index=True)
    action = Column(String(200), nullable=False)
    details = Column(Text, default="")
    performed_by = Column(String(100), default="System")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    ticket = relationship("Ticket", back_populates="timeline")


# ─── Notes Model ───────────────────────────────────────
class TicketNote(Base):
    __tablename__ = "ticket_notes"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    author = Column(String(100), nullable=False)
    is_internal = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    ticket = relationship("Ticket", back_populates="notes")
