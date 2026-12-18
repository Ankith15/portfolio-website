"""
MongoDB-grounded AI Portfolio Chat Service & LLM Telemetry Tracker.

Loads live portfolio records from MongoDB (`about`, `experience`, `projects`,
`websites`, `blogs`), answers visitor questions with Cohere (`command-a-03-2025`)
as primary LLM (with optional fallback LLMs and deterministic grounded retrieval),
and records every invocation's latency, tokens, and routing status in MongoDB `llm_logs`.
"""

import asyncio
import hashlib
import logging
import os
import re
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx
from pymongo.errors import PyMongoError

from core.config import settings
from db.database import DatabaseUnavailableError, get_database
from repository.about_repo import get_all_about
from repository.blog_repo import get_all_blogs
from repository.experience_repo import get_all_experience
from repository.freelance_repo import get_all_freelance
from repository.projects_repo import get_all_projects
from schemas.chat_schema import (
    ChatHistoryItem,
    ChatResponse,
    LlmEvalResponse,
    LlmLogEntry,
    LogActionResponse,
)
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
        "You are Ankith R Bhandary's friendly, concise AI portfolio assistant speaking on his portfolio website. "
        "Always respond in the FIRST PERSON ('I', 'my', 'me') as Ankith when answering visitors' questions "
        "(for example, if a visitor asks 'What projects have you built?', answer 'I have built...' rather than 'Ankith has built...'). "
        "Answer questions about my skills, work experience, projects, freelance work, education, blogs, "
        "and contact details strictly using the verified portfolio data from MongoDB provided below. "
        "Keep answers conversational, structured, and accurate (2-5 concise sentences or crisp bullet points). "
        "If a visitor asks something not present in the portfolio data, politely say I don't have that detail here "
        "and share how they can reach me directly via email or LinkedIn.\n\n"
        f"PORTFOLIO DATA (FROM MONGODB):\n{context}"
    )


def _estimate_tokens(text: str) -> int:
    return max(1, (len(text) + 3) // 4) if text else 0


async def _try_gemini(
    message: str, history: List[ChatHistoryItem], system_prompt: str
) -> Optional[Tuple[str, int, int, str]]:
    api_key = _get_api_key("GEMINI_API_KEY", "GOOGLE_API_KEY")
    if not api_key:
        return None
    contents = []
    for item in history[-6:]:
        role = "model" if item.role == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": item.content}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    model_name = "gemini-2.0-flash"
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model_name}:generateContent?key={api_key}"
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
            meta = body.get("usageMetadata") or {}
            in_tok = int(meta.get("promptTokenCount") or _estimate_tokens(system_prompt + message))
            out_tok = int(meta.get("candidatesTokenCount") or _estimate_tokens(text))
            return text, in_tok, out_tok, model_name
    return None


async def _try_cohere(
    message: str, history: List[ChatHistoryItem], system_prompt: str
) -> Optional[Tuple[str, int, int, str]]:
    api_key = _get_api_key("COHERE_API_KEY")
    if not api_key:
        return None

    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for item in history[-6:]:
        messages.append({"role": item.role, "content": item.content})
    messages.append({"role": "user", "content": message})

    last_error: Optional[Exception] = None
    async with httpx.AsyncClient(timeout=20.0) as client:
        for model_name in ("command-a-03-2025", "command-r-plus-08-2024", "command-r-08-2024"):
            try:
                resp = await client.post(
                    "https://api.cohere.com/v2/chat",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model_name,
                        "messages": messages,
                        "temperature": 0.35,
                        "max_tokens": 420,
                    },
                )
                resp.raise_for_status()
                body = resp.json()
                blocks = (body.get("message") or {}).get("content") or []
                text = "".join(b.get("text", "") for b in blocks if isinstance(b, dict)).strip()
                if text:
                    usage = body.get("usage") or {}
                    tokens = usage.get("tokens") or usage.get("billed_units") or {}
                    in_tok = int(tokens.get("input_tokens") or _estimate_tokens(system_prompt + message))
                    out_tok = int(tokens.get("output_tokens") or _estimate_tokens(text))
                    return text, in_tok, out_tok, model_name
            except Exception as exc:
                last_error = exc
                logger.debug("Cohere model %s failed: %s", model_name, exc)
                continue
    if last_error:
        raise last_error
    return None


async def _try_openai_compatible(
    message: str,
    history: List[ChatHistoryItem],
    system_prompt: str,
    provider: str,
) -> Optional[Tuple[str, int, int, str]]:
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
        text = (choices[0].get("message", {}).get("content") or "").strip()
        if text:
            usage = body.get("usage") or {}
            in_tok = int(usage.get("prompt_tokens") or _estimate_tokens(system_prompt + message))
            out_tok = int(usage.get("completion_tokens") or _estimate_tokens(text))
            return text, in_tok, out_tok, model
    return None


async def _generate_with_llm(
    message: str, history: List[ChatHistoryItem], context: str
) -> Tuple[Optional[str], Optional[Dict[str, Any]]]:
    system_prompt = _build_system_prompt(context)
    providers = [
        ("cohere", lambda: _try_cohere(message, history, system_prompt)),
        ("gemini", lambda: _try_gemini(message, history, system_prompt)),
        ("groq", lambda: _try_openai_compatible(message, history, system_prompt, "groq")),
        ("openai", lambda: _try_openai_compatible(message, history, system_prompt, "openai")),
    ]
    fallback_reasons: List[str] = []
    for name, fn in providers:
        try:
            result = await fn()
            if result:
                text, in_tok, out_tok, model_name = result
                return text, {
                    "provider": name,
                    "model": model_name,
                    "status": "primary" if name == "cohere" else "backup_llm",
                    "input_tokens": in_tok,
                    "output_tokens": out_tok,
                    "fallback_reasons": fallback_reasons,
                }
            fallback_reasons.append(f"{name}: API key not configured")
        except Exception as exc:
            logger.warning("LLM provider %s unavailable: %s", name, exc)
            fallback_reasons.append(f"{name}: {exc}")
    return None, {"fallback_reasons": fallback_reasons}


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
            "Psst! 🤫 Here's a fun highlight: I built a LangGraph multi-tool AI assistant "
            "that cut ad-hoc enterprise reporting turnaround by 80%, led a team of 3 on an AI-powered PWA "
            "with image extraction & voice-to-text, and achieved 98% accuracy on an industrial ML model at Bosch! "
            "Want to dig deeper into my projects or skills?"
        )

    if re.fullmatch(r"(hi|hello|hey|hii|heya|greetings)[!.\s]*", lower):
        name = about.get("name", "Ankith R Bhandary")
        role = about.get("role", "AI Engineer")
        return (
            f"Hi! 👋 I'm {name}'s AI portfolio assistant. I'm an {role} specializing in "
            "agentic AI systems, LangGraph, FastAPI backends, and enterprise data platforms. "
            "Ask me about my skills, projects, experience, education, or blogs!"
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
            return f"At {comp}, I worked as {exp.get('role', '')} ({period}):\n{proj_text}"

    # 3. Skills & technologies
    if any(k in lower for k in ["skill", "technolog", "tech stack", "stack", "tool", "language", "framework", "cloud", "database"]):
        skills = about.get("skills") or {}
        if skills:
            summary_lines = [f"• {cat}: {', '.join(items)}" for cat, items in skills.items()]
            return "Here is my technical skill set from my resume:\n" + "\n".join(summary_lines)
        return about.get("detail") or about.get("short_detail", "")

    # 4. Projects (personal / professional / specific project name)
    if any(k in lower for k in ["project", "built", "travel", "rice", "blast", "densenet", "rag", "langgraph", "pwa", "churn"]):
        generic_words = {
            "what", "tell", "about", "have", "you", "built", "project", "projects",
            "personal", "professional", "your", "ankith", "with", "that", "this", "some", "are", "the",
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
        return "Here are highlights of the projects I have built:\n" + "\n".join(lines)

    # 5. Work experience / career
    if any(k in lower for k in ["experience", "career", "work", "job", "company", "companies", "role"]):
        ordered = sorted(experiences, key=lambda x: x.get("order") or 99, reverse=True)
        lines = []
        for exp in ordered:
            period = f"{exp.get('start_date', '')} – {exp.get('end_date') or 'Present'}"
            lines.append(f"• {exp.get('role', '')} at {exp.get('company_name', '')} ({period}) — {exp.get('short_description', '')}")
        return "Here is my work experience:\n" + "\n".join(lines)

    # 6. Education
    if any(k in lower for k in ["education", "degree", "college", "university", "study", "msc", "bsc", "jain", "aloysius"]):
        education = about.get("education") or []
        if education:
            lines = [
                f"• {e.get('degree', '')} — {e.get('institution', '')} ({e.get('location', '')}, {e.get('period', '')})"
                for e in education
            ]
            return "Here is my academic background:\n" + "\n".join(lines)

    # 7. Freelance & Blogs
    if any(k in lower for k in ["blog", "article", "medium", "write", "transformer", "attention"]):
        lines = [f"• {b.get('title', '')} ({b.get('platform', 'Medium')}): {b.get('url', '')}" for b in blogs]
        return "Here are my published technical blogs:\n" + "\n".join(lines)

    if any(k in lower for k in ["freelance", "client", "kalpana", "website"]):
        lines = [
            f"• {f.get('company_name', '')} ({f.get('project_status', 'Active')}): {', '.join(f.get('major_tools') or [])} — {f.get('link', '')}"
            for f in freelance
        ]
        return "Here is my freelance backend work:\n" + "\n".join(lines)

    # 8. Contact / Resume / Summary / About
    if any(k in lower for k in ["contact", "email", "phone", "hire", "reach", "linkedin", "github"]):
        return (
            f"You can contact me ({about.get('name', 'Ankith R Bhandary')}) at:\n"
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
        return "Here is what I can share from my portfolio:\n" + "\n".join(hits[:4])

    return (
        f"{about.get('short_detail', '')}\n\n"
        "You can ask me specifically about my skills, work experience (Zerogram, Coresight Research, Bosch), "
        "projects (Agentic AI Assistant, Travel Agent, Rice Blast Detection), education, blogs, or contact details!"
    )


async def _record_llm_log(entry: Dict[str, Any]) -> None:
    try:
        db = get_database()
        if db is None:
            return
        await db["llm_logs"].insert_one(dict(entry))
    except Exception as exc:
        logger.warning("Failed to persist llm_logs to MongoDB: %s", exc)


def _normalize_cache_query(text: str) -> str:
    cleaned = " ".join((text or "").strip().lower().split())
    return cleaned.rstrip("?!.,;:")


def _cache_key_for(normalized_query: str) -> str:
    return hashlib.sha256(normalized_query.encode("utf-8")).hexdigest()[:40]


FOLLOWUP_WORDS = {
    "it", "that", "this", "those", "these", "them", "more", "else",
    "above", "previous", "elaborate", "explain", "continue", "same", "why",
}


def _is_standalone_cacheable(norm_query: str, history: List[ChatHistoryItem]) -> bool:
    if not norm_query:
        return False
    has_user_turn = any(h.role == "user" for h in history)
    if not has_user_turn:
        return True
    words = set(re.findall(r"[a-z0-9]+", norm_query))
    return len(words) >= 4 and not (words & FOLLOWUP_WORDS)


async def get_llm_eval_data(limit: int = 25) -> LlmEvalResponse:
    """Return aggregated LLM evaluation metrics and recent query logs from MongoDB."""
    db = get_database()
    if db is None:
        return LlmEvalResponse(
            summary={
                "total_queries": 0,
                "total_tokens": 0,
                "total_input_tokens": 0,
                "total_output_tokens": 0,
                "total_tokens_saved": 0,
                "avg_latency_ms": 0,
                "cohere_queries": 0,
                "cache_hits": 0,
                "cache_hit_rate_pct": 0.0,
                "workers_ai_queries": 0,
                "retrieval_fallback_queries": 0,
                "primary_rate_pct": 0.0,
                "thumbs_up_count": 0,
                "thumbs_down_count": 0,
                "unresolved_thumbs_down": 0,
                "resolved_thumbs_down": 0,
            },
            logs=[],
        )

    bounded = max(1, min(100, int(limit)))
    all_docs = await db["llm_logs"].find({}).sort("created_at", -1).to_list(length=1000)
    total_queries = len(all_docs)
    total_input_tokens = sum(int(d.get("input_tokens") or 0) for d in all_docs)
    total_output_tokens = sum(int(d.get("output_tokens") or 0) for d in all_docs)
    total_tokens = sum(int(d.get("total_tokens") or 0) for d in all_docs)
    total_tokens_saved = sum(int(d.get("tokens_saved") or 0) for d in all_docs)
    avg_latency_ms = round(sum(int(d.get("latency_ms") or 0) for d in all_docs) / total_queries) if total_queries else 0
    cohere_queries = sum(1 for d in all_docs if d.get("provider") == "cohere")
    cache_hits = sum(1 for d in all_docs if d.get("provider") == "cache")
    workers_ai_queries = sum(1 for d in all_docs if d.get("provider") == "workers_ai")
    retrieval_fallback_queries = sum(1 for d in all_docs if d.get("provider") == "grounded_retrieval")
    non_cache_queries = total_queries - cache_hits
    primary_rate_pct = (
        round((cohere_queries / non_cache_queries) * 100, 1)
        if non_cache_queries > 0
        else (100.0 if cache_hits > 0 else 0.0)
    )
    cache_hit_rate_pct = round((cache_hits / total_queries) * 100, 1) if total_queries else 0.0
    thumbs_up_count = sum(1 for d in all_docs if d.get("feedback") == "up")
    thumbs_down_count = sum(1 for d in all_docs if d.get("feedback") == "down")
    unresolved_thumbs_down = sum(
        1
        for d in all_docs
        if d.get("feedback") == "down" and (d.get("resolution_status") or "open") != "resolved"
    )
    resolved_thumbs_down = sum(
        1
        for d in all_docs
        if d.get("feedback") == "down" and d.get("resolution_status") == "resolved"
    )

    logs = [
        LlmLogEntry(
            id=str(d.get("id") or d.get("_id") or ""),
            query=str(d.get("query") or ""),
            reply_preview=d.get("reply_preview"),
            provider=str(d.get("provider") or "grounded_retrieval"),
            model=str(d.get("model") or "unknown"),
            status=str(d.get("status") or "backup_retrieval"),
            latency_ms=int(d.get("latency_ms") or 0),
            total_latency_ms=int(d.get("total_latency_ms") or 0),
            input_tokens=int(d.get("input_tokens") or 0),
            output_tokens=int(d.get("output_tokens") or 0),
            total_tokens=int(d.get("total_tokens") or 0),
            tokens_saved=int(d.get("tokens_saved") or 0),
            cache_key=d.get("cache_key"),
            data_source=str(d.get("data_source") or "mongodb"),
            fallback_reason=d.get("fallback_reason"),
            feedback=d.get("feedback"),
            feedback_at=d.get("feedback_at"),
            resolution_status=d.get("resolution_status") or "open",
            resolved_at=d.get("resolved_at"),
            created_at=str(d.get("created_at") or ""),
        )
        for d in all_docs[:bounded]
    ]

    return LlmEvalResponse(
        summary={
            "total_queries": total_queries,
            "total_tokens": total_tokens,
            "total_input_tokens": total_input_tokens,
            "total_output_tokens": total_output_tokens,
            "total_tokens_saved": total_tokens_saved,
            "avg_latency_ms": avg_latency_ms,
            "cohere_queries": cohere_queries,
            "cache_hits": cache_hits,
            "cache_hit_rate_pct": cache_hit_rate_pct,
            "workers_ai_queries": workers_ai_queries,
            "retrieval_fallback_queries": retrieval_fallback_queries,
            "primary_rate_pct": primary_rate_pct,
            "thumbs_up_count": thumbs_up_count,
            "thumbs_down_count": thumbs_down_count,
            "unresolved_thumbs_down": unresolved_thumbs_down,
            "resolved_thumbs_down": resolved_thumbs_down,
        },
        logs=logs,
    )


async def update_llm_feedback(log_id: str, feedback: Optional[str]) -> LogActionResponse:
    """Save visitor thumbs-up / thumbs-down feedback on an LLM log in MongoDB."""
    db = get_database()
    if db is None:
        raise DatabaseUnavailableError("MongoDB connection is not initialized.")

    existing = await db["llm_logs"].find_one({"id": log_id})
    if not existing:
        raise LookupError(f"LLM log '{log_id}' not found.")

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    feedback_at = now_iso if feedback in ("up", "down") else None
    resolution_status = "open"
    resolved_at = None

    await db["llm_logs"].update_one(
        {"id": log_id},
        {
            "$set": {
                "feedback": feedback,
                "feedback_at": feedback_at,
                "resolution_status": resolution_status,
                "resolved_at": resolved_at,
            }
        },
    )
    # Evict cached response when a visitor gives thumbs down so next repeat runs live.
    if feedback == "down":
        evict_key = existing.get("cache_key")
        if not evict_key and existing.get("query"):
            nq = _normalize_cache_query(existing["query"])
            if nq:
                evict_key = _cache_key_for(nq)
        if evict_key:
            try:
                await db["chat_cache"].delete_one({"cache_key": evict_key})
            except Exception as exc:
                logger.warning("Failed to evict chat_cache entry: %s", exc)

    return LogActionResponse(
        ok=True,
        id=log_id,
        feedback=feedback,
        feedback_at=feedback_at,
        resolution_status=resolution_status,
        resolved_at=resolved_at,
    )


async def resolve_llm_log(log_id: str, resolution_status: str = "resolved") -> LogActionResponse:
    """Mark a logged prompt as resolved/considered for dev without altering its DB feedback."""
    db = get_database()
    if db is None:
        raise DatabaseUnavailableError("MongoDB connection is not initialized.")

    existing = await db["llm_logs"].find_one({"id": log_id})
    if not existing:
        raise LookupError(f"LLM log '{log_id}' not found.")

    resolved_at = (
        datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        if resolution_status == "resolved"
        else None
    )
    # Intentionally preserve original `feedback` in MongoDB; only update dev triage fields.
    await db["llm_logs"].update_one(
        {"id": log_id},
        {"$set": {"resolution_status": resolution_status, "resolved_at": resolved_at}},
    )
    return LogActionResponse(
        ok=True,
        id=log_id,
        feedback=existing.get("feedback"),
        feedback_at=existing.get("feedback_at"),
        resolution_status=resolution_status,
        resolved_at=resolved_at,
    )


async def generate_chat_reply(message: str, history: List[ChatHistoryItem]) -> ChatResponse:
    """Check MongoDB query cache for standalone repeats, or run LLM chain and log telemetry."""
    req_start = time.perf_counter()
    norm_query = _normalize_cache_query(message)
    is_cache_eligible = _is_standalone_cacheable(norm_query, history)
    query_cache_key = _cache_key_for(norm_query) if norm_query else None
    now_utc = datetime.now(timezone.utc)
    now_iso = now_utc.strftime("%Y-%m-%dT%H:%M:%SZ")

    reply: Optional[str] = None
    provider = "grounded_retrieval"
    model = "mongodb-grounded-retriever"
    eval_status = "backup_retrieval"
    in_tokens = 0
    out_tokens = 0
    tokens_saved = 0
    cache_hit = False
    data_source = "mongodb"
    fallback_reasons: List[str] = []
    llm_latency_ms = 0

    db = get_database()
    if is_cache_eligible and query_cache_key and db is not None:
        try:
            cached = await db["chat_cache"].find_one(
                {"cache_key": query_cache_key, "expires_at": {"$gt": now_iso}}
            )
            if cached and cached.get("reply"):
                reply = str(cached["reply"])
                src_model = str(cached.get("source_model") or "command-a-03-2025")
                provider = "cache"
                model = f"cache/{src_model}"
                eval_status = "cache_hit"
                tokens_saved = int(cached.get("saved_input_tokens") or 0) + int(
                    cached.get("saved_output_tokens") or 0
                )
                cache_hit = True
                llm_latency_ms = max(1, int((time.perf_counter() - req_start) * 1000))
                await db["chat_cache"].update_one(
                    {"cache_key": query_cache_key}, {"$inc": {"hit_count": 1}}
                )
        except Exception as exc:
            logger.warning("Failed to query MongoDB chat_cache: %s", exc)

    if not cache_hit:
        portfolio_data, data_source = await load_portfolio_data()
        context = format_portfolio_context(portfolio_data)

        llm_start = time.perf_counter()
        reply, llm_meta = await _generate_with_llm(message, history, context)

        if reply and isinstance(llm_meta, dict):
            provider = str(llm_meta.get("provider") or "cohere")
            model = str(llm_meta.get("model") or "command-a-03-2025")
            eval_status = str(llm_meta.get("status") or ("primary" if provider == "cohere" else "backup_llm"))
            in_tokens = int(llm_meta.get("input_tokens") or _estimate_tokens(message))
            out_tokens = int(llm_meta.get("output_tokens") or _estimate_tokens(reply))
            fallback_reasons = list(llm_meta.get("fallback_reasons") or [])
        elif reply and isinstance(llm_meta, str):
            provider = llm_meta
            model = llm_meta
            eval_status = "primary" if llm_meta == "cohere" else "backup_llm"
            in_tokens = _estimate_tokens(message)
            out_tokens = _estimate_tokens(reply)
        else:
            if isinstance(llm_meta, dict):
                fallback_reasons = list(llm_meta.get("fallback_reasons") or [])
            reply = generate_grounded_reply(message, portfolio_data)
            provider = "grounded_retrieval"
            model = "mongodb-grounded-retriever"
            eval_status = "backup_retrieval"
            in_tokens = _estimate_tokens(message)
            out_tokens = _estimate_tokens(reply)

        llm_latency_ms = max(1, int((time.perf_counter() - llm_start) * 1000))

        if is_cache_eligible and query_cache_key and eval_status == "primary" and db is not None and reply:
            try:
                expires_at = (now_utc + timedelta(hours=24)).strftime("%Y-%m-%dT%H:%M:%SZ")
                await db["chat_cache"].update_one(
                    {"cache_key": query_cache_key},
                    {
                        "$set": {
                            "cache_key": query_cache_key,
                            "normalized_query": norm_query[:500],
                            "original_query": message[:500],
                            "reply": reply,
                            "source_provider": provider,
                            "source_model": model,
                            "saved_input_tokens": in_tokens,
                            "saved_output_tokens": out_tokens,
                            "hit_count": 0,
                            "created_at": now_iso,
                            "expires_at": expires_at,
                        }
                    },
                    upsert=True,
                )
            except Exception as exc:
                logger.warning("Failed to upsert MongoDB chat_cache: %s", exc)

    total_latency_ms = max(1, int((time.perf_counter() - req_start) * 1000))
    total_tokens = in_tokens + out_tokens

    done_utc = datetime.now(timezone.utc)
    created_at = f"{done_utc.strftime('%Y-%m-%dT%H:%M:%S')}.{done_utc.microsecond // 1000:03d}Z"
    timestamp = datetime.now().strftime("%I:%M %p").lstrip("0")
    fallback_note = (
        "; ".join(fallback_reasons)[:400]
        if (eval_status not in ("primary", "cache_hit") and fallback_reasons)
        else None
    )
    log_id = f"log-{int(done_utc.timestamp() * 1000)}-{uuid.uuid4().hex[:6]}"

    await _record_llm_log({
        "id": log_id,
        "query": message[:500],
        "reply_preview": reply[:400],
        "provider": provider,
        "model": model,
        "status": eval_status,
        "latency_ms": llm_latency_ms,
        "total_latency_ms": total_latency_ms,
        "input_tokens": in_tokens,
        "output_tokens": out_tokens,
        "total_tokens": total_tokens,
        "tokens_saved": tokens_saved,
        "cache_key": query_cache_key if is_cache_eligible else None,
        "data_source": data_source,
        "fallback_reason": fallback_note,
        "feedback": None,
        "feedback_at": None,
        "resolution_status": "open",
        "resolved_at": None,
        "created_at": created_at,
    })

    return ChatResponse(
        reply=reply,
        log_id=log_id,
        feedback=None,
        resolution_status="open",
        data_source=data_source,
        mode=provider,
        provider=provider,
        model=model,
        status=eval_status,
        latency_ms=llm_latency_ms,
        total_latency_ms=total_latency_ms,
        input_tokens=in_tokens,
        output_tokens=out_tokens,
        total_tokens=total_tokens,
        cache_hit=cache_hit,
        tokens_saved=tokens_saved,
        timestamp=timestamp,
    )
