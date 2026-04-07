from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc
from datetime import datetime, timezone
from typing import Optional, List

from database import get_db
from models import Ticket, Employee, TicketTimeline, TicketNote, TicketStatus
from schemas import (
    TicketCreate, TicketResponse, TicketUpdateStatus,
    TicketFeedback, NoteCreate, NoteResponse, TimelineResponse
)
from ai_service import analyze_ticket, generate_auto_response

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])


def find_best_employee(db: Session, department: str, skills: list) -> Optional[Employee]:
    """Find the best employee based on skill match, load, and availability."""
    candidates = (
        db.query(Employee)
        .filter(
            Employee.department == department,
            Employee.is_active == True,
            Employee.availability == "Available",
        )
        .all()
    )

    if not candidates:
        # Fallback: try busy employees in the department
        candidates = (
            db.query(Employee)
            .filter(
                Employee.department == department,
                Employee.is_active == True,
                Employee.availability != "On Leave",
            )
            .all()
        )

    if not candidates:
        return None

    def score_employee(emp: Employee) -> float:
        score = 0.0
        # Skill match (up to 50 points)
        emp_skills = [s.strip().lower() for s in emp.skill_tags.split(",") if s.strip()]
        matching = sum(1 for s in skills if s.lower() in emp_skills)
        if skills:
            score += (matching / len(skills)) * 50
        else:
            score += 25  # neutral if no skills specified

        # Lower load is better (up to 30 points)
        load_score = max(0, 30 - (emp.current_ticket_load * 5))
        score += load_score

        # Availability bonus (20 points)
        if emp.availability == "Available":
            score += 20
        elif emp.availability == "Busy":
            score += 5

        return score

    candidates.sort(key=score_employee, reverse=True)
    return candidates[0]


def add_timeline(db: Session, ticket_id: int, action: str, details: str = "", performed_by: str = "System"):
    """Add a timeline entry for a ticket."""
    entry = TicketTimeline(
        ticket_id=ticket_id,
        action=action,
        details=details,
        performed_by=performed_by,
    )
    db.add(entry)


@router.post("/", response_model=TicketResponse)
def create_ticket(ticket_data: TicketCreate, db: Session = Depends(get_db)):
    """Create a new ticket and run AI analysis."""
    # 1. Create the ticket
    ticket = Ticket(
        title=ticket_data.title,
        description=ticket_data.description,
        submitted_by=ticket_data.submitted_by,
        submitted_email=ticket_data.submitted_email,
    )
    db.add(ticket)
    db.flush()

    add_timeline(db, ticket.id, "Ticket Created", f"Submitted by {ticket_data.submitted_by}")

    # 2. Run AI Analysis
    analysis = analyze_ticket(ticket_data.title, ticket_data.description)

    ticket.category = analysis["category"]
    ticket.ai_summary = analysis["ai_summary"]
    ticket.severity = analysis["severity"]
    ticket.resolution_path = analysis["resolution_path"]
    ticket.sentiment = analysis["sentiment"]
    ticket.suggested_department = analysis["suggested_department"]
    ticket.confidence_score = analysis["confidence_score"]
    ticket.estimated_resolution_time = analysis["estimated_resolution_time"]

    add_timeline(
        db, ticket.id, "AI Analysis Complete",
        f"Category: {analysis['category']} | Severity: {analysis['severity']} | Path: {analysis['resolution_path']}"
    )

    # 3. Handle Auto-resolve vs Assign
    if analysis["resolution_path"] == "Auto-resolve":
        auto_response = generate_auto_response(ticket_data.title, ticket_data.description)
        ticket.auto_response = auto_response
        ticket.status = TicketStatus.RESOLVED.value
        ticket.resolved_at = datetime.now(timezone.utc)
        ticket.department = analysis["suggested_department"]
        add_timeline(db, ticket.id, "Auto-Resolved", "AI generated an automatic response")
    else:
        # Route to department and find best employee
        ticket.department = analysis["suggested_department"]
        skills = analysis.get("suggested_employee_skills", [])
        best_employee = find_best_employee(db, analysis["suggested_department"], skills)

        if best_employee:
            ticket.assigned_to = best_employee.id
            ticket.status = TicketStatus.ASSIGNED.value
            ticket.assigned_at = datetime.now(timezone.utc)
            best_employee.current_ticket_load += 1
            add_timeline(
                db, ticket.id, "Assigned to Employee",
                f"Assigned to {best_employee.name} ({best_employee.department})",
            )
        else:
            ticket.status = TicketStatus.NEW.value
            add_timeline(
                db, ticket.id, "Routing Failed",
                f"No available employee in {analysis['suggested_department']}. Ticket awaiting manual assignment.",
            )

    db.commit()
    db.refresh(ticket)

    # Eager load relationships
    ticket = (
        db.query(Ticket)
        .options(joinedload(Ticket.assignee), joinedload(Ticket.timeline), joinedload(Ticket.notes))
        .filter(Ticket.id == ticket.id)
        .first()
    )

    return ticket


@router.get("/", response_model=List[TicketResponse])
def list_tickets(
    status: Optional[str] = None,
    department: Optional[str] = None,
    severity: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = Query(default="created_at", regex="^(created_at|severity|status|department)$"),
    order: str = Query(default="desc", regex="^(asc|desc)$"),
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    """List tickets with filtering, sorting, and pagination."""
    query = db.query(Ticket).options(joinedload(Ticket.assignee))

    if status:
        query = query.filter(Ticket.status == status)
    if department:
        query = query.filter(Ticket.department == department)
    if severity:
        query = query.filter(Ticket.severity == severity)
    if search:
        query = query.filter(
            (Ticket.title.ilike(f"%{search}%")) | (Ticket.description.ilike(f"%{search}%"))
        )

    if order == "desc":
        query = query.order_by(desc(getattr(Ticket, sort_by, Ticket.created_at)))
    else:
        query = query.order_by(getattr(Ticket, sort_by, Ticket.created_at))

    tickets = query.offset(skip).limit(limit).all()
    return tickets


@router.get("/{ticket_id}", response_model=TicketResponse)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    """Get a single ticket with full details."""
    ticket = (
        db.query(Ticket)
        .options(
            joinedload(Ticket.assignee),
            joinedload(Ticket.timeline),
            joinedload(Ticket.notes),
        )
        .filter(Ticket.id == ticket_id)
        .first()
    )
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.patch("/{ticket_id}/status")
def update_ticket_status(ticket_id: int, data: TicketUpdateStatus, db: Session = Depends(get_db)):
    """Update ticket status and optionally reassign."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    old_status = ticket.status
    ticket.status = data.status

    if data.status in [TicketStatus.RESOLVED.value, TicketStatus.CLOSED.value]:
        ticket.resolved_at = datetime.now(timezone.utc)
        # Decrease assignee load
        if ticket.assigned_to:
            assignee = db.query(Employee).filter(Employee.id == ticket.assigned_to).first()
            if assignee and assignee.current_ticket_load > 0:
                assignee.current_ticket_load -= 1

    if data.assigned_to is not None and data.assigned_to != ticket.assigned_to:
        # Decrease old assignee load
        if ticket.assigned_to:
            old_assignee = db.query(Employee).filter(Employee.id == ticket.assigned_to).first()
            if old_assignee and old_assignee.current_ticket_load > 0:
                old_assignee.current_ticket_load -= 1

        # Increase new assignee load
        new_assignee = db.query(Employee).filter(Employee.id == data.assigned_to).first()
        if new_assignee:
            new_assignee.current_ticket_load += 1
            ticket.assigned_to = data.assigned_to
            ticket.assigned_at = datetime.now(timezone.utc)
            add_timeline(db, ticket.id, "Reassigned", f"Reassigned to {new_assignee.name}")

    add_timeline(db, ticket.id, "Status Updated", f"{old_status} → {data.status}")
    db.commit()

    return {"message": "Status updated", "new_status": data.status}


@router.post("/{ticket_id}/feedback")
def submit_feedback(ticket_id: int, data: TicketFeedback, db: Session = Depends(get_db)):
    """Submit feedback on auto-resolved ticket."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    ticket.auto_resolve_helpful = data.helpful
    add_timeline(
        db, ticket.id, "Feedback Received",
        f"User marked auto-resolution as {'helpful' if data.helpful else 'not helpful'}"
    )

    if not data.helpful:
        # Re-open and route to human
        ticket.status = TicketStatus.NEW.value
        ticket.resolution_path = "Assign to department"
        ticket.resolved_at = None

        skills = []
        best_employee = find_best_employee(db, ticket.suggested_department or ticket.department, skills)
        if best_employee:
            ticket.assigned_to = best_employee.id
            ticket.status = TicketStatus.ASSIGNED.value
            ticket.assigned_at = datetime.now(timezone.utc)
            best_employee.current_ticket_load += 1
            add_timeline(db, ticket.id, "Re-routed to Human", f"Assigned to {best_employee.name}")

    db.commit()
    return {"message": "Feedback recorded"}


@router.post("/{ticket_id}/notes", response_model=NoteResponse)
def add_note(ticket_id: int, data: NoteCreate, db: Session = Depends(get_db)):
    """Add a note to a ticket."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    note = TicketNote(
        ticket_id=ticket_id,
        content=data.content,
        author=data.author,
        is_internal=data.is_internal,
    )
    db.add(note)
    add_timeline(db, ticket_id, "Note Added", f"{'Internal' if data.is_internal else 'Public'} note by {data.author}")
    db.commit()
    db.refresh(note)
    return note
