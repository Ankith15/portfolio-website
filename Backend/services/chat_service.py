"""
MongoDB-grounded AI Portfolio Chat Service.

Loads live portfolio records from MongoDB (`about`, `experience`, `projects`,
`websites`, `blogs`), formats them into structured context, and answers visitor
questions via an available LLM provider (Gemini, Cohere, Groq, OpenAI) or a
deterministic retrieval-grounded responder over the live MongoDB records.
"""

import asyncio
import logging
import os
import re
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

import httpx
from pymongo.errors import PyMongoError

from core.config import settings
from db.database import DatabaseUnavailableError
from repository.about_repo import get_all_about
from repository.blog_repo import get_all_blogs
from repository.experience_repo import get_all_experience
from repository.freelance_repo import get_all_freelance
from repository.projects_repo import get_all_projects
from schemas.chat_schema import ChatHistoryItem, ChatResponse
from seed_from_resume import build_resume_seed_payload

logger = logging.getLogger(__name__)


def _dump_model(model: Any) -> Dict[str, Any]:
    return model.model_dump() if hasattr(model, "model_dump") else model.dict()


def _load_resume_fallback_data() -> Dict[str, Any]:
    payload = build_resume_seed_payload()
    return {
        "about": _dump_model(payload["about"]),
        "experiences": [_dump_model(e) for e in payload["experiences"]],
        "projects": [_dump_model(p) for p in payload["projects"]],
        "freelance": [_dump_model(f) for f in payload["freelance"]],
        "blogs": [_dump_model(b) for b in payload["blogs"]],
    }


async def load_portfolio_data() -> Tuple[Dict[str, Any], str]:
    """Fetch all active portfolio collections from MongoDB concurrently, with resume fallback if DB is unreachable."""
    try:
        about_list, experiences, projects, freelance, blogs = await asyncio.gather(
            get_all_about(),
            get_all_experience(),
            get_all_projects(only_active=True),
            get_all_freelance(only_active=True),
            get_all_blogs(only_active=True),
        )
        data = {
            "about": about_list[0] if about_list else {},
            "experiences": experiences or [],
            "projects": projects or [],
            "freelance": freelance or [],
            "blogs": blogs or [],
        }
        # If MongoDB is connected but collections haven't been seeded yet, use resume fallback
        if not data["about"] and not data["experiences"] and not data["projects"]:
            logger.warning("MongoDB collections are empty; using parsed resume data fallback.")
            return _load_resume_fallback_data(), "resume_fallback"
        return data, "mongodb"
    except (DatabaseUnavailableError, PyMongoError) as exc:
        logger.warning("MongoDB unavailable (%s); serving chat from parsed resume fallback.", exc)
        return _load_resume_fallback_data(), "resume_fallback"


def format_portfolio_context(data: Dict[str, Any]) -> str:
    """Serialize live MongoDB portfolio documents into a clean prompt context."""
    lines: List[str] = []
    about = data.get("about", {})
    if about:
        lines.append("=== PROFILE & SUMMARY ===")
        lines.append(f"Name: {about.get('name', 'Ankith R Bhandary')}")
        if about.get("role"):
            lines.append(f"Current Role: {about['role']}")
        if about.get("detail") or about.get("short_detail"):
            lines.append(f"Summary: {about.get('detail') or about.get('short_detail')}")
        contact_parts = [
            f"Email: {about['email']}" if about.get("email") else None,
            f"Phone: {about['phone']}" if about.get("phone") else None,
            f"GitHub: {about['github_url']}" if about.get("github_url") else None,
            f"LinkedIn: {about['linkedin_url']}" if about.get("linkedin_url") else None,
            f"Location: {about['current_address']}" if about.get("current_address") else None,
        ]
        contact_str = " | ".join(p for p in contact_parts if p)
        if contact_str:
            lines.append(f"Contact: {contact_str}")

        skills = about.get("skills") or {}
        if skills:
            lines.append("\n=== TECHNICAL SKILLS ===")
            for category, items in skills.items():
                lines.append(f"- {category}: {', '.join(items)}")

        education = about.get("education") or []
        if education:
            lines.append("\n=== EDUCATION ===")
            for edu in education:
                lines.append(
                    f"- {edu.get('degree', '')} — {edu.get('institution', '')} "
                    f"({edu.get('location', '')}, {edu.get('period', '')})"
                )

    experiences = data.get("experiences") or []
    if experiences:
        lines.append("\n=== WORK EXPERIENCE ===")
        for exp in sorted(experiences, key=lambda x: x.get("order") or 99, reverse=True):
            period = f"{exp.get('start_date', '')} – {exp.get('end_date') or ('Present' if exp.get('is_working') else '')}"
            lines.append(
                f"- {exp.get('role', '')} at {exp.get('company_name', '')} ({period}"
                f"{', ' + exp['mode'] if exp.get('mode') else ''})"
            )
            if exp.get("short_description"):
                lines.append(f"  Overview: {exp['short_description']}")
            for proj in exp.get("projects") or []:
                tools = ", ".join(proj.get("major_tools") or [])
                desc = " ".join(proj.get("description") or []) or proj.get("short_description", "")
                lines.append(f"  * {proj.get('name', 'Project')} [{tools}]: {desc}")

    projects = data.get("projects") or []
    if projects:
        lines.append("\n=== PROJECTS ===")
        for proj in projects:
            tools = ", ".join(proj.get("major_tools") or [])
            company = f" ({proj['company']})" if proj.get("company") else ""
            cat = proj.get("category", "project")
            desc = proj.get("short_description") or " ".join(proj.get("description") or [])
            link = proj.get("github_link") or proj.get("link") or ""
            lines.append(f"- [{cat.upper()}] {proj.get('name', '')}{company} | Tools: {tools}")
            if desc:
                lines.append(f"  Details: {desc}")
            if link:
                lines.append(f"  Link: {link}")

    freelance = data.get("freelance") or []
    if freelance:
        lines.append("\n=== FREELANCE WORK ===")
        for item in freelance:
            tools = ", ".join(item.get("major_tools") or [])
            lines.append(
                f"- {item.get('company_name', '')} ({item.get('project_status') or 'Active'}): "
                f"{item.get('short_description', '')} | Tools: {tools} | URL: {item.get('link', '')}"
            )

    blogs = data.get("blogs") or []
    if blogs:
        lines.append("\n=== TECHNICAL BLOGS ===")
        for blog in blogs:
            tools = ", ".join(blog.get("tools") or [])
            lines.append(
                f"- {blog.get('title', '')} ({blog.get('platform', 'Medium')}): "
                f"{blog.get('summary', '')} | Topics: {tools} | URL: {blog.get('url', '')}"
            )

    return "\n".join(lines)


def _get_api_key(*names: str) -> Optional[str]:
    for name in names:
        val = getattr(settings, name, None) or os.environ.get(name)
        if val and val.strip():
            return val.strip()
    return None


def _build_system_prompt(context: str) -> str:
    return (
        "You are Ankith R Bhandary's friendly, concise AI portfolio assistant embedded on his portfolio website. "
        "Answer questions about Ankith's skills, work experience, projects, freelance work, education, blogs, "
        "and contact details strictly using the verified portfolio data from MongoDB provided below. "
        "Keep answers conversational, structured, and accurate (2-5 concise sentences or crisp bullet points). "
        "If a visitor asks something not present in the portfolio data, politely say you don't have that detail "
        "and share how they can reach Ankith directly via email or LinkedIn.\n\n"
        f"PORTFOLIO DATA (FROM MONGODB):\n{context}"
    )


async def _try_gemini(
    message: str, history: List[ChatHistoryItem], system_prompt: str
) -> Optional[str]:
    api_key = _get_api_key("GEMINI_API_KEY", "GOOGLE_API_KEY")
    if not api_key:
        return None
    contents = []
    for item in history[-6:]:
        role = "model" if item.role == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": item.content}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.0-flash:generateContent?key={api_key}"
    )
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 450},
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(url, json=payload)
        resp.raise_for_status()
        body = resp.json()
    candidates = body.get("candidates") or []
    if candidates:
        parts = candidates[0].get("content", {}).get("parts") or []
        text = "".join(p.get("text", "") for p in parts).strip()
        if text:
            return text
    return None


async def _try_cohere(
    message: str, history: List[ChatHistoryItem], system_prompt: str
) -> Optional[str]:
    api_key = _get_api_key("COHERE_API_KEY")
    if not api_key:
        return None
    import cohere

    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for item in history[-6:]:
        messages.append({"role": item.role, "content": item.content})
    messages.append({"role": "user", "content": message})

    async with cohere.AsyncClientV2(api_key=api_key, timeout=15.0) as client:
        for model_name in ("command-a-03-2025", "command-r-plus-08-2024", "command-r-08-2024"):
            try:
                resp = await client.chat(
                    model=model_name,
                    messages=messages,
                    temperature=0.4,
                    max_tokens=450,
                )
                content = resp.message.content if resp.message else None
                if content:
                    text = "".join(getattr(block, "text", "") for block in content).strip()
                    if text:
                        return text
            except Exception as exc:
                logger.debug("Cohere model %s failed: %s", model_name, exc)
                continue
    return None


async def _try_openai_compatible(
    message: str,
    history: List[ChatHistoryItem],
    system_prompt: str,
    provider: str,
) -> Optional[str]:
    if provider == "groq":
        api_key = _get_api_key("GROQ_API_KEY")
        url = "https://api.groq.com/openai/v1/chat/completions"
        model = "llama-3.3-70b-versatile"
    else:
        api_key = _get_api_key("OPENAI_API_KEY")
        url = "https://api.openai.com/v1/chat/completions"
        model = "gpt-4o-mini"

    if not api_key:
        return None

    messages = [{"role": "system", "content": system_prompt}]
    for item in history[-6:]:
        messages.append({"role": item.role, "content": item.content})
    messages.append({"role": "user", "content": message})

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            url,
            headers={"Authorization": f"Bearer {api_key}"},
            json={"model": model, "messages": messages, "temperature": 0.4, "max_tokens": 450},
        )
        resp.raise_for_status()
        body = resp.json()
    choices = body.get("choices") or []
    if choices:
        return (choices[0].get("message", {}).get("content") or "").strip() or None
    return None


async def _generate_with_llm(
    message: str, history: List[ChatHistoryItem], context: str
) -> Tuple[Optional[str], Optional[str]]:
    system_prompt = _build_system_prompt(context)
    providers = [
        ("gemini", lambda: _try_gemini(message, history, system_prompt)),
        ("cohere", lambda: _try_cohere(message, history, system_prompt)),
        ("groq", lambda: _try_openai_compatible(message, history, system_prompt, "groq")),
        ("openai", lambda: _try_openai_compatible(message, history, system_prompt, "openai")),
    ]
    for name, fn in providers:
        try:
            reply = await fn()
            if reply:
                return reply, name
        except Exception as exc:
            logger.warning("LLM provider %s unavailable: %s", name, exc)
    return None, None


def generate_grounded_reply(message: str, data: Dict[str, Any]) -> str:
    """
    Deterministic retrieval-grounded responder built directly from MongoDB documents.
    Used when no external LLM API key is active or reachable.
    """
    lower = message.lower().strip()
    about = data.get("about", {})
    experiences = data.get("experiences", [])
    projects = data.get("projects", [])
    freelance = data.get("freelance", [])
    blogs = data.get("blogs", [])

    # 1. Greetings or "secret" curiosity questions
    if "secret" in lower:
        return (
            "Psst! 🤫 Here's a fun highlight about Ankith: he built a LangGraph multi-tool AI assistant "
            "that cut ad-hoc enterprise reporting turnaround by 80%, led a team of 3 on an AI-powered PWA "
            "with image extraction & voice-to-text, and achieved 98% accuracy on an industrial ML model at Bosch! "
            "Want to dig deeper into his projects or skills?"
        )

    if re.fullmatch(r"(hi|hello|hey|hii|heya|greetings)[!.\s]*", lower):
        name = about.get("name", "Ankith R Bhandary")
        role = about.get("role", "AI Engineer")
        return (
            f"Hi! 👋 I'm {name}'s AI portfolio assistant. Ankith is an {role} specializing in "
            "agentic AI systems, LangGraph, FastAPI backends, and enterprise data platforms. "
            "Ask me about his skills, projects, experience, education, or blogs!"
        )

    # 2. Specific company queries
    for exp in experiences:
        comp = exp.get("company_name", "")
        if comp and comp.lower().split()[0] in lower:
            period = f"{exp.get('start_date', '')} – {exp.get('end_date') or 'Present'}"
            proj_lines = []
            for p in exp.get("projects") or []:
                proj_lines.append(f"• {p.get('name')}: {p.get('short_description', '')}")
            proj_text = "\n".join(proj_lines) if proj_lines else exp.get("short_description", "")
            return f"At {comp}, Ankith worked as {exp.get('role', '')} ({period}):\n{proj_text}"

    # 3. Skills & technologies
    if any(k in lower for k in ["skill", "technolog", "tech stack", "stack", "tool", "language", "framework", "cloud", "database"]):
        skills = about.get("skills") or {}
        if skills:
            summary_lines = [f"• {cat}: {', '.join(items)}" for cat, items in skills.items()]
            return "Here is Ankith's technical skill set from his resume:\n" + "\n".join(summary_lines)
        return about.get("detail") or about.get("short_detail", "")

    # 4. Projects (personal / professional / specific project name)
    if any(k in lower for k in ["project", "built", "travel", "rice", "blast", "densenet", "rag", "langgraph", "pwa", "churn"]):
        generic_words = {
            "what", "tell", "about", "have", "built", "project", "projects",
            "personal", "professional", "your", "ankith", "with", "that", "this", "some",
        }
        specific_words = [w for w in re.findall(r"[a-z0-9]+", lower) if len(w) > 2 and w not in generic_words]
        matching = [
            p for p in projects
            if specific_words and any(
                word in f"{p.get('name', '')} {p.get('short_description', '')} {' '.join(p.get('all_tools') or [])}".lower()
                for word in specific_words
            )
        ]
        if matching:
            selected = matching
        elif "personal" in lower:
            selected = [p for p in projects if p.get("category") == "personal"]
        elif "professional" in lower:
            selected = [p for p in projects if p.get("category") == "professional"]
        else:
            selected = projects[:5]
        lines = []
        for p in selected:
            tools = ", ".join((p.get("major_tools") or [])[:4])
            comp = f" ({p['company']})" if p.get("company") else ""
            lines.append(f"• {p.get('name', '')}{comp} [{tools}]: {p.get('short_description', '')}")
        return "Here are highlights of Ankith's projects:\n" + "\n".join(lines)

    # 5. Work experience / career
    if any(k in lower for k in ["experience", "career", "work", "job", "company", "companies", "role"]):
        ordered = sorted(experiences, key=lambda x: x.get("order") or 99, reverse=True)
        lines = []
        for exp in ordered:
            period = f"{exp.get('start_date', '')} – {exp.get('end_date') or 'Present'}"
            lines.append(f"• {exp.get('role', '')} at {exp.get('company_name', '')} ({period}) — {exp.get('short_description', '')}")
        return "Ankith's work experience:\n" + "\n".join(lines)

    # 6. Education
    if any(k in lower for k in ["education", "degree", "college", "university", "study", "msc", "bsc", "jain", "aloysius"]):
        education = about.get("education") or []
        if education:
            lines = [
                f"• {e.get('degree', '')} — {e.get('institution', '')} ({e.get('location', '')}, {e.get('period', '')})"
                for e in education
            ]
            return "Ankith's academic background:\n" + "\n".join(lines)

    # 7. Freelance & Blogs
    if any(k in lower for k in ["blog", "article", "medium", "write", "transformer", "attention"]):
        lines = [f"• {b.get('title', '')} ({b.get('platform', 'Medium')}): {b.get('url', '')}" for b in blogs]
        return "Ankith's published technical blogs:\n" + "\n".join(lines)

    if any(k in lower for k in ["freelance", "client", "kalpana", "website"]):
        lines = [
            f"• {f.get('company_name', '')} ({f.get('project_status', 'Active')}): {', '.join(f.get('major_tools') or [])} — {f.get('link', '')}"
            for f in freelance
        ]
        return "Ankith's freelance backend work:\n" + "\n".join(lines)

    # 8. Contact / Resume / Summary / About
    if any(k in lower for k in ["contact", "email", "phone", "hire", "reach", "linkedin", "github"]):
        return (
            f"You can contact {about.get('name', 'Ankith R Bhandary')} at:\n"
            f"• Email: {about.get('email', 'ankith15bhandary@gmail.com')}\n"
            f"• Phone: {about.get('phone', '7619121233')}\n"
            f"• LinkedIn: {about.get('linkedin_url', '')}\n"
            f"• GitHub: {about.get('github_url', '')}"
        )

    if any(k in lower for k in ["about", "who", "summary", "introduce", "ankith", "profile"]):
        return about.get("detail") or about.get("short_detail", "")

    # 9. General keyword search across all MongoDB records
    keywords = [w for w in re.findall(r"[a-z0-9]+", lower) if len(w) > 2]
    hits: List[str] = []
    for p in projects:
        blob = f"{p.get('name', '')} {p.get('short_description', '')} {' '.join(p.get('all_tools') or [])}".lower()
        if any(kw in blob for kw in keywords):
            hits.append(f"• Project — {p.get('name')}: {p.get('short_description', '')}")
    for exp in experiences:
        blob = f"{exp.get('company_name', '')} {exp.get('role', '')} {exp.get('short_description', '')}".lower()
        if any(kw in blob for kw in keywords):
            hits.append(f"• Experience — {exp.get('role')} at {exp.get('company_name')}: {exp.get('short_description', '')}")
    if hits:
        return "Here is what I found in Ankith's portfolio:\n" + "\n".join(hits[:4])

    return (
        f"{about.get('short_detail', '')}\n\n"
        "You can ask me specifically about Ankith's skills, work experience (Zerogram, Coresight Research, Bosch), "
        "projects (Agentic AI Assistant, Travel Agent, Rice Blast Detection), education, blogs, or contact details!"
    )


async def generate_chat_reply(message: str, history: List[ChatHistoryItem]) -> ChatResponse:
    """Load MongoDB portfolio context (or resume fallback when DB offline) and produce a grounded reply."""
    portfolio_data, data_source = await load_portfolio_data()
    context = format_portfolio_context(portfolio_data)

    reply, provider = await _generate_with_llm(message, history, context)
    if reply and provider:
        mode = provider
    else:
        reply = generate_grounded_reply(message, portfolio_data)
        mode = "grounded_retrieval"

    timestamp = datetime.now().strftime("%I:%M %p").lstrip("0")
    return ChatResponse(
        reply=reply,
        data_source=data_source,
        mode=mode,
        timestamp=timestamp,
    )
