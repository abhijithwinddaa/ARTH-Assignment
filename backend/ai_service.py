import os
import json
import re
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))
MODEL = "llama-3.3-70b-versatile"


ANALYSIS_SYSTEM_PROMPT = """You are an expert IT support ticket analyst for a large enterprise. Your job is to analyze incoming support tickets and produce a structured JSON classification.

RULES:
1. You MUST return ONLY valid JSON — no markdown, no explanation, no wrapping.
2. Every field listed below is REQUIRED.
3. "category" must be exactly one of: Billing, Bug, Access, HR, Server, DB, Feature, Other
4. "severity" must be exactly one of: Critical, High, Medium, Low
5. "resolution_path" must be exactly one of: Auto-resolve, Assign to department
6. "sentiment" must be exactly one of: Frustrated, Neutral, Polite
7. "suggested_department" must be exactly one of: Engineering, DevOps, Finance, HR, IT, Product, Marketing, Legal
8. "confidence_score" is a number between 0 and 100.
9. "estimated_resolution_time" is a human-readable string like "2 hours", "1 day".

AUTO-RESOLVE CRITERIA — mark as "Auto-resolve" ONLY if the issue is:
- Password reset instructions
- How to apply for leave or find HR policies
- General FAQs about tools, systems, or processes
- Status update requests
- Simple billing clarification queries
- Any question that can be fully answered with standard documentation

SEVERITY RULES:
- Database corruption / data loss → Critical
- Server down / performance degradation → Critical
- Security breach / access compromise → Critical
- Payment / payroll errors → High
- Access / account lock issues → High
- Legal / compliance → High
- Regular bugs → Medium
- Feature requests → Low
- General questions → Low

DEPARTMENT ROUTING:
- Database issue / data corruption → Engineering
- Server down / performance → Engineering or DevOps
- Payroll / salary / reimbursement → Finance
- Leave / HR policy / onboarding → HR
- Access permissions / account lock → IT
- Product bug / feature request → Product or Engineering
- Marketing / content / branding → Marketing
- Legal / compliance → Legal

OUTPUT FORMAT (JSON):
{
  "category": "string",
  "ai_summary": "2-3 sentence summary of the issue",
  "severity": "string",
  "resolution_path": "string",
  "sentiment": "string",
  "suggested_department": "string",
  "suggested_employee_skills": ["skill1", "skill2"],
  "confidence_score": number,
  "estimated_resolution_time": "string"
}"""


AUTO_RESOLVE_SYSTEM_PROMPT = """You are a professional IT support assistant. A user has submitted a ticket that can be auto-resolved without human intervention.

Write a helpful, professional response that:
1. Acknowledges the specific issue the user raised (NOT generic)
2. Provides clear, step-by-step instructions to resolve it
3. Is warm and professional in tone
4. Ends with: "Was this helpful? Please let us know using the feedback option below."

Keep the response concise but thorough. Use bullet points or numbered steps where appropriate.
Return ONLY the response text — no JSON, no markdown code blocks."""


def analyze_ticket(title: str, description: str) -> dict:
    """Send ticket to Groq LLM for structured analysis."""
    user_message = f"TICKET TITLE: {title}\n\nTICKET DESCRIPTION: {description}"

    try:
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": ANALYSIS_SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.1,
            max_tokens=800,
        )

        content = response.choices[0].message.content.strip()

        # Parse JSON — handle potential markdown wrapping
        if content.startswith("```"):
            content = re.sub(r"```(?:json)?\s*", "", content)
            content = content.rstrip("`").strip()

        analysis = json.loads(content)

        # Validate and set defaults for required fields
        valid_categories = ["Billing", "Bug", "Access", "HR", "Server", "DB", "Feature", "Other"]
        valid_severities = ["Critical", "High", "Medium", "Low"]
        valid_sentiments = ["Frustrated", "Neutral", "Polite"]
        valid_paths = ["Auto-resolve", "Assign to department"]
        valid_depts = ["Engineering", "DevOps", "Finance", "HR", "IT", "Product", "Marketing", "Legal"]

        analysis["category"] = analysis.get("category", "Other")
        if analysis["category"] not in valid_categories:
            analysis["category"] = "Other"

        analysis["severity"] = analysis.get("severity", "Medium")
        if analysis["severity"] not in valid_severities:
            analysis["severity"] = "Medium"

        analysis["sentiment"] = analysis.get("sentiment", "Neutral")
        if analysis["sentiment"] not in valid_sentiments:
            analysis["sentiment"] = "Neutral"

        analysis["resolution_path"] = analysis.get("resolution_path", "Assign to department")
        if analysis["resolution_path"] not in valid_paths:
            analysis["resolution_path"] = "Assign to department"

        analysis["suggested_department"] = analysis.get("suggested_department", "IT")
        if analysis["suggested_department"] not in valid_depts:
            analysis["suggested_department"] = "IT"

        analysis["confidence_score"] = min(100, max(0, float(analysis.get("confidence_score", 75))))
        analysis["ai_summary"] = analysis.get("ai_summary", "Ticket requires review.")
        analysis["estimated_resolution_time"] = analysis.get("estimated_resolution_time", "4 hours")
        analysis["suggested_employee_skills"] = analysis.get("suggested_employee_skills", [])

        return analysis

    except json.JSONDecodeError as e:
        return {
            "category": "Other",
            "ai_summary": "AI analysis encountered a parsing error. Manual review recommended.",
            "severity": "Medium",
            "resolution_path": "Assign to department",
            "sentiment": "Neutral",
            "suggested_department": "IT",
            "suggested_employee_skills": [],
            "confidence_score": 50.0,
            "estimated_resolution_time": "4 hours",
        }
    except Exception as e:
        return {
            "category": "Other",
            "ai_summary": f"AI analysis failed: {str(e)}. Manual review recommended.",
            "severity": "Medium",
            "resolution_path": "Assign to department",
            "sentiment": "Neutral",
            "suggested_department": "IT",
            "suggested_employee_skills": [],
            "confidence_score": 0.0,
            "estimated_resolution_time": "Unknown",
        }


def generate_auto_response(title: str, description: str) -> str:
    """Generate an auto-resolution response for a ticket."""
    user_message = f"TICKET TITLE: {title}\n\nTICKET DESCRIPTION: {description}"

    try:
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": AUTO_RESOLVE_SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.3,
            max_tokens=600,
        )

        return response.choices[0].message.content.strip()

    except Exception as e:
        return (
            "We apologize, but we were unable to generate an automatic response "
            "at this time. Your ticket has been flagged for manual review by our "
            "support team. We'll get back to you shortly."
        )
