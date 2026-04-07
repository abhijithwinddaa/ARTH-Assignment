# NexusDesk - Advanced AI Ticketing System 🚀

NexusDesk is an ultra-premium, AI-powered ticketing system designed to streamline IT support through intelligent analysis, auto-resolution, and workload-aware routing. Built with a modern FastAPI backend and a React/Vite frontend, it leverages advanced Large Language Models (via Groq API) to handle support queries with enterprise-level efficiency.

## 🌟 Key Features

1. **Intelligent AI Triage**
   - Automatically categorizes tickets (Billing, Access, Server, HR, etc.)
   - Assesses severity (Low, Medium, High, Critical)
   - Performs sentiment analysis to detect frustrated users
   - Estimates resolution time based on past data

2. **Auto-Resolution Engine**
   - Identifies common FAQs and standard processes (e.g., password resets, leave policies)
   - Generates professional, step-by-step resolution paths instantly without human intervention
   - Reduces initial human workload by offloading repetitive queries 

3. **Smart Workload-Aware Routing**
   - Matches incoming tickets to employee skill sets (e.g., Python, AWS, Database)
   - Monitors active ticket loads per employee
   - Routes to the most suitable, available agent in the correct department to prevent bottlenecks

4. **Automated Escalation System**
   - SLA Monitoring: A background scheduler checks for High/Critical tickets unresolved within set SLA thresholds (e.g., 2 hours).
   - Automatically reassigns and escalates breached tickets.

5. **Premium Interactive UI & Analytics**
   - Built with a stunning Black, White, and Gold-Yellow design system utilizing glass-morphism.
   - Comprehensive Analytics Dashboard tracking auto-resolution rates, department loads, and system health.
   - Full Employee Directory to manage department teams, skills, and availability.

## 🛠️ Tech Stack

**Backend**
- Python 3.9+
- FastAPI (High-performance web framework)
- SQLAlchemy with SQLite (Database management)
- Groq API (`llama-3.3-70b-versatile` for lightning-fast AI inference)
- APScheduler (For background SLA monitoring)
- Pydantic (Data validation)

**Frontend**
- React (Vite) for blazing fast builds
- Tailwind CSS (For utility-first styling with custom tokens)
- Recharts (For analytics visualizations)
- Framer Motion (For fluid micro-animations)
- Lucide React (Iconography)

## 📦 Setup & Installation Instructions

### Prerequisites
- Python 3.9 or higher
- Node.js v18 or higher
- A Groq API Key

### Backend Setup
1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   # Windows
   python -m venv venv
   .\venv\Scripts\activate
   # macOS/Linux
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure Environment Variables:
   Create a `.env` file in the `backend` directory and add your Groq API Key:
   ```env
   GROQ_API_KEY=your_actual_api_key_here
   DATABASE_URL=sqlite:///./ticket_system.db
   ```
5. Start the backend server:
   ```bash
   python -m uvicorn main:app --reload --port 8000
   ```
   *(The database is automatically created and seeded with sample employees on startup).*

### Frontend Setup
1. Open a new terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.

## 📸 Screenshots

### 1. Dashboard View
![Dashboard](screenshots/dashboard.png)

### 2. AI Auto-Resolution (Leave Application FAQ)
![Auto Resolve](screenshots/auto_resolve.png)

### 3. Ticket Analysis (Critical Incident)
![Critical DB Incident](screenshots/critical_db.png)

### 4. Semantic AI Routing (IT Access Issue)
![AI Routing](screenshots/ai_routing.png)

## ⚠️ Known Limitations & Future Improvements
- **Real-Time Updates**: Currently relies on fetching/polling. Implementing WebSockets would allow instant UI updates when AI finishes processing or when an SLA is breached.
- **Authentication**: The system currently lacks a formal login/auth flow. A planned future update involves integrating OAuth2 (e.g., JWT) to distinguish between regular users submitting tickets and Support Agents working on the dashboard.
- **Database Scaling**: SQLite is used for simplicity and portability. For a large enterprise deployment, migrating to PostgreSQL with connection pooling would improve concurrency and durability.
- **File Attachments**: Implementing S3 buckets to allow users to attach log files or error screenshots to their tickets to aid AI context.

---
*Developed for the ARTH Assignment submission showcasing advanced full-stack capabilities with Agentic AI integration.*
