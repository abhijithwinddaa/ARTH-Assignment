from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from apscheduler.schedulers.background import BackgroundScheduler
from datetime import datetime, timezone, timedelta

from database import engine, Base, SessionLocal
from models import Employee, Ticket, TicketTimeline, TicketStatus
from routers import tickets, employees, analytics


# ─── Escalation Logic ──────────────────────────────────
def check_escalations():
    """Auto-escalate high/critical tickets not picked up within 2 hours."""
    db = SessionLocal()
    try:
        two_hours_ago = datetime.now(timezone.utc) - timedelta(hours=2)
        stale_tickets = (
            db.query(Ticket)
            .filter(
                Ticket.severity.in_(["High", "Critical"]),
                Ticket.status.in_(["New", "Assigned"]),
                Ticket.is_escalated == False,
                Ticket.created_at <= two_hours_ago,
            )
            .all()
        )

        for ticket in stale_tickets:
            ticket.is_escalated = True
            # Try to find another available employee
            from routers.tickets import find_best_employee
            new_assignee = find_best_employee(db, ticket.department, [])
            if new_assignee and (ticket.assigned_to is None or new_assignee.id != ticket.assigned_to):
                # Decrease old load
                if ticket.assigned_to:
                    old_emp = db.query(Employee).filter(Employee.id == ticket.assigned_to).first()
                    if old_emp and old_emp.current_ticket_load > 0:
                        old_emp.current_ticket_load -= 1
                ticket.assigned_to = new_assignee.id
                ticket.assigned_at = datetime.now(timezone.utc)
                new_assignee.current_ticket_load += 1

                entry = TicketTimeline(
                    ticket_id=ticket.id,
                    action="Escalated & Reassigned",
                    details=f"Ticket escalated due to SLA breach. Reassigned to {new_assignee.name}.",
                    performed_by="System (Escalation)",
                )
                db.add(entry)
            else:
                entry = TicketTimeline(
                    ticket_id=ticket.id,
                    action="Escalated",
                    details="Ticket escalated due to SLA breach. No alternative assignee available.",
                    performed_by="System (Escalation)",
                )
                db.add(entry)

        db.commit()
    except Exception as e:
        db.rollback()
        print(f"Escalation check error: {e}")
    finally:
        db.close()


# ─── Seed Data ─────────────────────────────────────────
def seed_employees(db):
    """Seed the database with sample employees across departments."""
    if db.query(Employee).count() > 0:
        return

    employees_data = [
        # Engineering
        {"name": "Arjun Mehta", "email": "arjun.mehta@company.com", "department": "Engineering", "role": "Senior Backend Engineer", "skill_tags": "Python,Django,FastAPI,Database,PostgreSQL,API"},
        {"name": "Priya Sharma", "email": "priya.sharma@company.com", "department": "Engineering", "role": "Full Stack Developer", "skill_tags": "React,Node.js,TypeScript,MongoDB,Bug Fixing"},
        {"name": "Ravi Kumar", "email": "ravi.kumar@company.com", "department": "Engineering", "role": "Database Administrator", "skill_tags": "Database,SQL,PostgreSQL,MySQL,Data Recovery,Performance"},
        # DevOps
        {"name": "Neha Gupta", "email": "neha.gupta@company.com", "department": "DevOps", "role": "DevOps Lead", "skill_tags": "AWS,Docker,Kubernetes,CI/CD,Server,Monitoring,Linux"},
        {"name": "Vikram Singh", "email": "vikram.singh@company.com", "department": "DevOps", "role": "SRE Engineer", "skill_tags": "Server,Networking,Load Balancing,Terraform,Monitoring"},
        # Finance
        {"name": "Anita Desai", "email": "anita.desai@company.com", "department": "Finance", "role": "Finance Manager", "skill_tags": "Payroll,Salary,Reimbursement,Accounting,Budgets"},
        {"name": "Suresh Patel", "email": "suresh.patel@company.com", "department": "Finance", "role": "Accounts Executive", "skill_tags": "Billing,Invoicing,Payments,Tax,Compliance"},
        # HR
        {"name": "Meera Joshi", "email": "meera.joshi@company.com", "department": "HR", "role": "HR Manager", "skill_tags": "Recruitment,Onboarding,Leave Management,Policy,Employee Relations"},
        {"name": "Karthik Iyer", "email": "karthik.iyer@company.com", "department": "HR", "role": "HR Executive", "skill_tags": "Leave,Attendance,Training,Benefits,Documentation"},
        # IT
        {"name": "Deepak Nair", "email": "deepak.nair@company.com", "department": "IT", "role": "IT Support Lead", "skill_tags": "Access Control,Active Directory,Password,VPN,Networking,Security"},
        {"name": "Sneha Reddy", "email": "sneha.reddy@company.com", "department": "IT", "role": "System Administrator", "skill_tags": "Server,Windows,Linux,Access,Permissions,Hardware"},
        # Product
        {"name": "Amit Verma", "email": "amit.verma@company.com", "department": "Product", "role": "Product Manager", "skill_tags": "Feature,Roadmap,UX,Requirements,Bug Triage,Sprint Planning"},
        {"name": "Pooja Kulkarni", "email": "pooja.kulkarni@company.com", "department": "Product", "role": "Product Analyst", "skill_tags": "Analytics,Feature,User Research,A/B Testing,Data"},
        # Marketing
        {"name": "Rohit Agarwal", "email": "rohit.agarwal@company.com", "department": "Marketing", "role": "Marketing Lead", "skill_tags": "Content,Branding,Campaign,Social Media,SEO"},
        # Legal
        {"name": "Kavita Bhat", "email": "kavita.bhat@company.com", "department": "Legal", "role": "Legal Counsel", "skill_tags": "Compliance,Contracts,Legal,Policy,Regulations,GDPR"},
    ]

    for emp_data in employees_data:
        db.add(Employee(**emp_data))

    db.commit()
    print(f"✅ Seeded {len(employees_data)} employees")


# ─── App Lifespan ──────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_employees(db)
    db.close()

    # Start escalation scheduler
    scheduler = BackgroundScheduler()
    scheduler.add_job(check_escalations, "interval", minutes=5)
    scheduler.start()
    print("🚀 AI Ticketing System started")

    yield

    # Shutdown
    scheduler.shutdown()


# ─── FastAPI App ───────────────────────────────────────
app = FastAPI(
    title="AI Ticketing System",
    description="Intelligent ticket analysis, auto-resolution, and smart routing",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tickets.router)
app.include_router(employees.router)
app.include_router(analytics.router)


@app.get("/")
def root():
    return {"message": "AI Ticketing System API", "docs": "/docs"}
