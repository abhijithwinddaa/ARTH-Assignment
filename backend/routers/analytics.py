from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timezone, timedelta

from database import get_db
from models import Ticket, Employee
from schemas import AnalyticsOverview, DepartmentLoad, CategoryCount

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/overview", response_model=AnalyticsOverview)
def get_overview(db: Session = Depends(get_db)):
    """Get high-level analytics overview."""
    total = db.query(func.count(Ticket.id)).scalar() or 0
    open_tickets = (
        db.query(func.count(Ticket.id))
        .filter(Ticket.status.notin_(["Resolved", "Closed"]))
        .scalar() or 0
    )
    resolved = (
        db.query(func.count(Ticket.id))
        .filter(Ticket.status.in_(["Resolved", "Closed"]))
        .scalar() or 0
    )
    auto_resolved = (
        db.query(func.count(Ticket.id))
        .filter(Ticket.resolution_path == "Auto-resolve")
        .scalar() or 0
    )
    escalated = (
        db.query(func.count(Ticket.id))
        .filter(Ticket.is_escalated == True)
        .scalar() or 0
    )

    # Auto-resolution success rate
    auto_helpful = (
        db.query(func.count(Ticket.id))
        .filter(Ticket.resolution_path == "Auto-resolve", Ticket.auto_resolve_helpful == True)
        .scalar() or 0
    )
    auto_feedback_total = (
        db.query(func.count(Ticket.id))
        .filter(Ticket.resolution_path == "Auto-resolve", Ticket.auto_resolve_helpful.isnot(None))
        .scalar() or 0
    )
    success_rate = (auto_helpful / auto_feedback_total * 100) if auto_feedback_total > 0 else 0.0

    # Average resolution time
    resolved_tickets = (
        db.query(Ticket)
        .filter(Ticket.resolved_at.isnot(None), Ticket.created_at.isnot(None))
        .all()
    )
    if resolved_tickets:
        total_hours = sum(
            (t.resolved_at - t.created_at).total_seconds() / 3600
            for t in resolved_tickets
        )
        avg_time = total_hours / len(resolved_tickets)
    else:
        avg_time = 0.0

    return AnalyticsOverview(
        total_tickets=total,
        open_tickets=open_tickets,
        resolved_tickets=resolved,
        auto_resolved_tickets=auto_resolved,
        escalated_tickets=escalated,
        auto_resolution_success_rate=round(success_rate, 1),
        avg_resolution_time_hours=round(avg_time, 2),
    )


@router.get("/department-load", response_model=list[DepartmentLoad])
def get_department_load(db: Session = Depends(get_db)):
    """Get ticket count by department."""
    results = (
        db.query(Ticket.department, func.count(Ticket.id))
        .filter(Ticket.department != "")
        .group_by(Ticket.department)
        .all()
    )
    return [DepartmentLoad(department=dept, count=count) for dept, count in results]


@router.get("/categories", response_model=list[CategoryCount])
def get_top_categories(db: Session = Depends(get_db)):
    """Get top recurring ticket categories."""
    one_week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    results = (
        db.query(Ticket.category, func.count(Ticket.id))
        .filter(Ticket.created_at >= one_week_ago, Ticket.category != "")
        .group_by(Ticket.category)
        .order_by(func.count(Ticket.id).desc())
        .limit(5)
        .all()
    )
    return [CategoryCount(category=cat, count=count) for cat, count in results]


@router.get("/resolution-time-by-dept")
def get_resolution_time_by_dept(db: Session = Depends(get_db)):
    """Average resolution time by department."""
    tickets = (
        db.query(Ticket)
        .filter(Ticket.resolved_at.isnot(None), Ticket.department != "")
        .all()
    )
    dept_times: dict = {}
    for t in tickets:
        hours = (t.resolved_at - t.created_at).total_seconds() / 3600
        dept_times.setdefault(t.department, []).append(hours)

    return [
        {"department": dept, "avg_hours": round(sum(times) / len(times), 2)}
        for dept, times in dept_times.items()
    ]
