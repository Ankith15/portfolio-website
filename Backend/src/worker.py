"""
Cloudflare Python Worker Backend for Ankith's Portfolio.

Runs natively on Cloudflare Workers (`python_workers`) backed by Cloudflare D1
(`self.env.DB`), Cohere as Primary LLM (`COHERE_API_KEY`), Cloudflare Workers AI
(`self.env.AI`) as Backup 1, and deterministic D1-grounded retrieval as Backup 2.
Every `/api/chat` query is logged into the D1 `llm_logs` table for live
LLM evaluation and telemetry tracking.
"""

from datetime import datetime, timedelta, timezone
import hashlib
import json
import re
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, urlparse

from workers import Response, WorkerEntrypoint, fetch

try:
    from js import JSON as JsJSON
except ImportError:
    JsJSON = None


CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json; charset=utf-8",
}

COHERE_MODEL = "command-a-03-2025"
WORKERS_AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"


def _to_py(value: Any) -> Any:
    return value.to_py() if hasattr(value, "to_py") else value


def _to_js_obj(data: Any) -> Any:
    if JsJSON is not None:
        return JsJSON.parse(json.dumps(data))
    return data


def _json_response(data: Any, status: int = 200) -> Response:
    return Response(
        json.dumps(data, ensure_ascii=False),
        status=status,
        headers=CORS_HEADERS,
    )


def _json_loads(raw: Optional[str], default: Any) -> Any:
    if not raw:
        return default
    try:
        return json.loads(raw)
    except Exception:
        return default


def _estimate_tokens(text: str) -> int:
    if not text:
        return 0
    return max(1, len(text) // 4)


def _normalize_cache_query(text: str) -> str:
    cleaned = " ".join((text or "").strip().lower().split())
    return cleaned.rstrip("?!.,;:")


def _cache_key_for(normalized_query: str) -> str:
    return hashlib.sha256(normalized_query.encode("utf-8")).hexdigest()[:40]


FOLLOWUP_WORDS = {
    "it", "that", "this", "those", "these", "them", "more", "else",
    "above", "previous", "elaborate", "explain", "continue", "same", "why",
}


def _is_standalone_cacheable(norm_query: str, clean_history: List[Any]) -> bool:
    if not norm_query:
        return False
    has_user_turn = any(isinstance(h, dict) and h.get("role") == "user" for h in clean_history)
    if not has_user_turn:
        return True
    words = set(re.findall(r"[a-z0-9]+", norm_query))
    return len(words) >= 4 and not (words & FOLLOWUP_WORDS)


def _d1_param(val: Any) -> Any:
    if val is None:
        return JsJSON.parse("null") if JsJSON is not None else ""
    return val


async def _d1_all(db: Any, sql: str, *params: Any) -> List[Dict[str, Any]]:
    stmt = db.prepare(sql)
    if params:
        stmt = stmt.bind(*[_d1_param(p) for p in params])
    res = _to_py(await stmt.all())
    if isinstance(res, dict):
        return res.get("results") or []
    return []


async def _d1_first(db: Any, sql: str, *params: Any) -> Optional[Dict[str, Any]]:
    rows = await _d1_all(db, sql, *params)
    return rows[0] if rows else None


async def _d1_run(db: Any, sql: str, *params: Any) -> Any:
    stmt = db.prepare(sql)
    if params:
        stmt = stmt.bind(*[_d1_param(p) for p in params])
    return _to_py(await stmt.run())


def _deserialize_about(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "role": row.get("role"),
        "detail": row["detail"],
        "short_detail": row["short_detail"],
        "email": row.get("email"),
        "phone": row.get("phone"),
        "github_url": row.get("github_url"),
        "linkedin_url": row.get("linkedin_url"),
        "portfolio_url": row.get("portfolio_url"),
        "permanent_address": row.get("permanent_address"),
        "current_address": row.get("current_address"),
        "permanent_address_link": row.get("permanent_address_link"),
        "current_address_link": row.get("current_address_link"),
        "skills": _json_loads(row.get("skills_json"), {}),
        "education": _json_loads(row.get("education_json"), []),
    }


def _deserialize_experience(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "company_name": row["company_name"],
        "role": row["role"],
        "start_date": row.get("start_date"),
        "end_date": row.get("end_date"),
        "is_working": bool(row.get("is_working", 0)),
        "mode": row.get("mode"),
        "order": row.get("sort_order"),
        "short_description": row.get("short_description"),
        "projects": _json_loads(row.get("projects_json"), []),
    }


def _deserialize_project(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "area": row.get("area"),
        "category": row.get("category") or "personal",
        "company": row.get("company"),
        "metrics": row.get("metrics"),
        "order": row.get("sort_order"),
        "major_tools": _json_loads(row.get("major_tools_json"), []),
        "all_tools": _json_loads(row.get("all_tools_json"), []),
        "short_description": row.get("short_description"),
        "description": _json_loads(row.get("description_json"), []),
        "contributors": _json_loads(row.get("contributors_json"), {}),
        "status": bool(row.get("status", 1)),
        "link": row.get("link"),
        "github_link": row.get("github_link"),
    }


def _deserialize_freelance(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "company_name": row["company_name"],
        "area": row.get("area") or "backend",
        "project_status": row.get("project_status"),
        "major_tools": _json_loads(row.get("major_tools_json"), []),
        "all_tools": _json_loads(row.get("all_tools_json"), []),
        "short_description": row.get("short_description"),
        "description": _json_loads(row.get("description_json"), []),
        "contributors": _json_loads(row.get("contributors_json"), {}),
        "status": bool(row.get("status", 1)),
        "link": row.get("link"),
    }


def _deserialize_blog(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "platform": row.get("platform") or "Medium",
        "url": row["url"],
        "tools": _json_loads(row.get("tools_json"), []),
        "summary": row.get("summary"),
        "status": bool(row.get("status", 1)),
        "order": row.get("sort_order", 0),
    }


def _format_context(data: Dict[str, Any]) -> str:
    lines: List[str] = []
    about = data.get("about") or {}
    if about:
        lines.append("=== PROFILE & SUMMARY ===")
        lines.append(f"Name: {about.get('name', 'Ankith R Bhandary')}")
        if about.get("role"):
            lines.append(f"Current Role: {about['role']}")
        if about.get("detail") or about.get("short_detail"):
            lines.append(f"Summary: {about.get('detail') or about.get('short_detail')}")
        lines.append(
            f"Contact: Email {about.get('email', '')} | Phone {about.get('phone', '')} | "
            f"GitHub {about.get('github_url', '')} | LinkedIn {about.get('linkedin_url', '')}"
        )
        skills = about.get("skills") or {}
        if skills:
            lines.append("\n=== TECHNICAL SKILLS ===")
            for cat, items in skills.items():
                lines.append(f"- {cat}: {', '.join(items)}")
        edu = about.get("education") or []
        if edu:
            lines.append("\n=== EDUCATION ===")
            for item in edu:
                lines.append(
                    f"- {item.get('degree', '')} — {item.get('institution', '')} "
                    f"({item.get('location', '')}, {item.get('period', '')})"
                )

    exps = data.get("experiences") or []
    if exps:
        lines.append("\n=== WORK EXPERIENCE ===")
        for exp in sorted(exps, key=lambda x: x.get("order") or 99, reverse=True):
            period = f"{exp.get('start_date', '')} – {exp.get('end_date') or 'Present'}"
            lines.append(
                f"- {exp.get('role', '')} at {exp.get('company_name', '')} ({period}, {exp.get('mode', '')}): "
                f"{exp.get('short_description', '')}"
            )
            for proj in exp.get("projects") or []:
                lines.append(f"  * {proj.get('name', '')}: {proj.get('short_description', '')}")

    projs = data.get("projects") or []
    if projs:
        lines.append("\n=== PROJECTS ===")
        for p in projs:
            tools = ", ".join(p.get("major_tools") or [])
            comp = f" ({p['company']})" if p.get("company") else ""
            lines.append(
                f"- [{(p.get('category') or 'project').upper()}] {p.get('name', '')}{comp} "
                f"[{tools}]: {p.get('short_description', '')}"
            )

    freelance = data.get("freelance") or []
    if freelance:
        lines.append("\n=== FREELANCE ===")
        for f in freelance:
            lines.append(
                f"- {f.get('company_name', '')} ({f.get('project_status', '')}): "
                f"{', '.join(f.get('major_tools') or [])} ({f.get('link', '')})"
            )

    blogs = data.get("blogs") or []
    if blogs:
        lines.append("\n=== BLOGS ===")
        for b in blogs:
            lines.append(f"- {b.get('title', '')} ({b.get('platform', 'Medium')}): {b.get('url', '')}")

    return "\n".join(lines)


def _grounded_fallback_reply(message: str, data: Dict[str, Any]) -> str:
    lower = message.lower().strip()
    about = data.get("about") or {}
    experiences = data.get("experiences") or []
    projects = data.get("projects") or []
    freelance = data.get("freelance") or []
    blogs = data.get("blogs") or []

    if "secret" in lower:
        return (
            "Psst! 🤫 Here's a fun highlight: I built a LangGraph multi-tool AI assistant "
            "that cut ad-hoc enterprise reporting turnaround by 80%, led a team of 3 on an AI-powered PWA "
            "with image extraction & voice-to-text, and achieved 98% accuracy on an industrial ML model at Bosch! "
            "Want to explore my projects or skills?"
        )

    if re.fullmatch(r"(hi|hello|hey|hii|heya|greetings)[!.\s]*", lower):
        return (
            f"Hi! 👋 I'm {about.get('name', 'Ankith R Bhandary')}'s AI portfolio assistant. "
            f"I'm an {about.get('role', 'AI Engineer')} specializing in agentic AI systems, "
            "LangGraph, FastAPI backends, and enterprise data platforms. Ask me about my skills, "
            "projects, experience, education, or blogs!"
        )

    for exp in experiences:
        comp = exp.get("company_name") or ""
        if comp and comp.lower().split()[0] in lower:
            period = f"{exp.get('start_date', '')} – {exp.get('end_date') or 'Present'}"
            proj_lines = [
                f"• {p.get('name')}: {p.get('short_description', '')}"
                for p in (exp.get("projects") or [])
            ]
            body = "\n".join(proj_lines) if proj_lines else exp.get("short_description", "")
            return f"At {comp}, I worked as {exp.get('role', '')} ({period}):\n{body}"

    if any(k in lower for k in ["skill", "technolog", "tech stack", "stack", "tool", "language", "framework", "cloud", "database"]):
        skills = about.get("skills") or {}
        if skills:
            lines = [f"• {cat}: {', '.join(items)}" for cat, items in skills.items()]
            return "Here is my technical skill set:\n" + "\n".join(lines)
        return about.get("detail") or about.get("short_detail", "")

    if any(k in lower for k in ["project", "built", "travel", "rice", "blast", "densenet", "rag", "langgraph", "pwa", "churn", "raptor"]):
        generic = {
            "what", "tell", "about", "have", "you", "built", "project", "projects",
            "personal", "professional", "your", "ankith", "with", "that", "this", "some", "are", "the",
        }
        words = [w for w in re.findall(r"[a-z0-9]+", lower) if len(w) > 2 and w not in generic]
        matching = [
            p for p in projects
            if words and any(
                w in f"{p.get('name', '')} {p.get('short_description', '')} {' '.join(p.get('all_tools') or [])}".lower()
                for w in words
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
        lines = [
            f"• {p.get('name', '')}"
            f"{' (' + p['company'] + ')' if p.get('company') else ''} "
            f"[{', '.join((p.get('major_tools') or [])[:4])}]: {p.get('short_description', '')}"
            for p in selected
        ]
        return "Here are highlights of the projects I have built:\n" + "\n".join(lines)

    if any(k in lower for k in ["experience", "career", "work", "job", "company", "companies", "role"]):
        ordered = sorted(experiences, key=lambda x: x.get("order") or 99, reverse=True)
        lines = [
            f"• {e.get('role', '')} at {e.get('company_name', '')} "
            f"({e.get('start_date', '')} – {e.get('end_date') or 'Present'}) — {e.get('short_description', '')}"
            for e in ordered
        ]
        return "Here is my work experience:\n" + "\n".join(lines)

    if any(k in lower for k in ["education", "degree", "college", "university", "study", "msc", "bsc", "jain", "aloysius"]):
        edu = about.get("education") or []
        lines = [
            f"• {e.get('degree', '')} — {e.get('institution', '')} ({e.get('location', '')}, {e.get('period', '')})"
            for e in edu
        ]
        return "Here is my academic background:\n" + "\n".join(lines)

    if any(k in lower for k in ["blog", "article", "medium", "write", "transformer", "attention"]):
        lines = [f"• {b.get('title', '')} ({b.get('platform', 'Medium')}): {b.get('url', '')}" for b in blogs]
        return "Here are my published technical blogs:\n" + "\n".join(lines)

    if any(k in lower for k in ["freelance", "client", "kalpana", "website"]):
        lines = [
            f"• {f.get('company_name', '')} ({f.get('project_status', 'Active')}): "
            f"{', '.join(f.get('major_tools') or [])} — {f.get('link', '')}"
            for f in freelance
        ]
        return "Here is my freelance backend work:\n" + "\n".join(lines)

    if any(k in lower for k in ["contact", "email", "phone", "hire", "reach", "linkedin", "github"]):
        return (
            f"You can contact me ({about.get('name', 'Ankith R Bhandary')}) at:\n"
            f"• Email: {about.get('email', 'ankith15bhandary@gmail.com')}\n"
            f"• Phone: {about.get('phone', '7619121233')}\n"
            f"• LinkedIn: {about.get('linkedin_url', '')}\n"
            f"• GitHub: {about.get('github_url', '')}"
        )

    return (
        f"{about.get('short_detail', '')}\n\n"
        "You can ask me about my skills, work experience (Zerogram, Prodigal AI, Coresight Research, Bosch), "
        "projects, education, blogs, or contact details!"
    )


async def _call_cohere(
    api_key: str, messages: List[Dict[str, str]]
) -> Tuple[str, int, int]:
    """Tier 1: Call Cohere v2 Chat REST API and return (reply, input_tokens, output_tokens)."""
    payload = {
        "model": COHERE_MODEL,
        "messages": messages,
        "max_tokens": 420,
        "temperature": 0.35,
    }
    resp = await fetch(
        "https://api.cohere.com/v2/chat",
        method="POST",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        body=json.dumps(payload),
    )
    status_code = int(getattr(resp, "status", 0) or 0)
    raw_text = str(await resp.text())
    if status_code != 200:
        raise RuntimeError(f"Cohere HTTP {status_code}: {raw_text[:200]}")

    body = json.loads(raw_text)
    msg_obj = body.get("message") or {}
    blocks = msg_obj.get("content") or []
    reply = "".join(
        b.get("text", "") for b in blocks if isinstance(b, dict)
    ).strip()
    if not reply:
        raise RuntimeError("Cohere returned empty text")

    usage = body.get("usage") or {}
    tokens = usage.get("tokens") or usage.get("billed_units") or {}
    in_tok = int(tokens.get("input_tokens") or 0)
    out_tok = int(tokens.get("output_tokens") or 0)
    return reply, in_tok, out_tok


async def _call_workers_ai(
    ai_binding: Any, messages: List[Dict[str, str]], prompt_text: str
) -> Tuple[str, int, int]:
    """Tier 2: Call Cloudflare Workers AI and return (reply, input_tokens, output_tokens)."""
    raw = await ai_binding.run(
        WORKERS_AI_MODEL,
        _to_js_obj({"messages": messages, "max_tokens": 420, "temperature": 0.35}),
    )
    ai_res = _to_py(raw)
    if not isinstance(ai_res, dict):
        raise RuntimeError(f"Unexpected Workers AI payload type: {type(ai_res).__name__}")
    reply = (ai_res.get("response") or "").strip()
    if not reply:
        raise RuntimeError("Workers AI returned empty response")
    usage = ai_res.get("usage") or {}
    in_tok = int(usage.get("prompt_tokens") or _estimate_tokens(prompt_text))
    out_tok = int(usage.get("completion_tokens") or _estimate_tokens(reply))
    return reply, in_tok, out_tok


class Default(WorkerEntrypoint):
    async def fetch(self, request):
        method = str(request.method).upper()
        if method == "OPTIONS":
            return Response("", status=204, headers=CORS_HEADERS)

        parsed = urlparse(str(request.url))
        path = parsed.path.rstrip("/") or "/"
        query = parse_qs(parsed.query)
        db = getattr(self.env, "DB", None)

        try:
            if path == "/" and method == "GET":
                return _json_response({
                    "message": "Welcome to Ankith's Portfolio Backend API on Cloudflare Workers!",
                    "status": "healthy",
                    "runtime": "cloudflare-workers-python",
                    "database": "cloudflare-d1",
                    "ai_primary": f"cohere/{COHERE_MODEL}",
                    "ai_backup": f"workers_ai/{WORKERS_AI_MODEL}",
                    "version": "1.1.0",
                })

            if path == "/api/health" and method == "GET":
                if db is None:
                    return _json_response({"status": "healthy", "database": "disconnected", "database_name": "portfolio-db"})
                await _d1_first(db, "SELECT 1 AS ok")
                return _json_response({"status": "healthy", "database": "connected", "database_name": "portfolio-db"})

            if db is None:
                return _json_response({"detail": "D1 database binding 'DB' is not configured"}, status=503)

            if path == "/api/about" and method == "GET":
                rows = await _d1_all(db, "SELECT * FROM about")
                return _json_response([_deserialize_about(r) for r in rows])

            if path.startswith("/api/about/") and method == "GET":
                item_id = path.split("/api/about/", 1)[1]
                row = await _d1_first(db, "SELECT * FROM about WHERE id = ?", item_id)
                if not row:
                    return _json_response({"detail": f"About entry '{item_id}' not found"}, status=404)
                return _json_response(_deserialize_about(row))

            if path == "/api/experience" and method == "GET":
                rows = await _d1_all(db, "SELECT * FROM experience ORDER BY sort_order ASC")
                return _json_response([_deserialize_experience(r) for r in rows])

            if path == "/api/projects" and method == "GET":
                category = query.get("category", [None])[0]
                only_active = query.get("only_active", ["false"])[0].lower() == "true"
                clauses: List[str] = []
                params: List[Any] = []
                if category:
                    clauses.append("category = ?")
                    params.append(category)
                if only_active:
                    clauses.append("status = 1")
                where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
                rows = await _d1_all(db, f"SELECT * FROM projects {where_sql} ORDER BY sort_order ASC", *params)
                return _json_response([_deserialize_project(r) for r in rows])

            if path == "/api/freelance" and method == "GET":
                only_active = query.get("only_active", ["false"])[0].lower() == "true"
                sql = "SELECT * FROM websites WHERE status = 1" if only_active else "SELECT * FROM websites"
                rows = await _d1_all(db, sql)
                return _json_response([_deserialize_freelance(r) for r in rows])

            if path == "/api/blogs" and method == "GET":
                only_active = query.get("only_active", ["false"])[0].lower() == "true"
                sql = (
                    "SELECT * FROM blogs WHERE status = 1 ORDER BY sort_order ASC"
                    if only_active
                    else "SELECT * FROM blogs ORDER BY sort_order ASC"
                )
                rows = await _d1_all(db, sql)
                return _json_response([_deserialize_blog(r) for r in rows])

            if path in ("/api/llm-eval", "/api/llm-logs") and method == "GET":
                raw_limit = query.get("limit", ["25"])[0]
                try:
                    limit = max(1, min(100, int(raw_limit)))
                except ValueError:
                    limit = 25

                agg = await _d1_first(
                    db,
                    """
                    SELECT
                      COUNT(*) AS total_queries,
                      COALESCE(SUM(total_tokens), 0) AS total_tokens,
                      COALESCE(SUM(input_tokens), 0) AS total_input_tokens,
                      COALESCE(SUM(output_tokens), 0) AS total_output_tokens,
                      COALESCE(SUM(tokens_saved), 0) AS total_tokens_saved,
                      COALESCE(ROUND(AVG(latency_ms)), 0) AS avg_latency_ms,
                      COALESCE(SUM(CASE WHEN provider = 'cohere' THEN 1 ELSE 0 END), 0) AS cohere_queries,
                      COALESCE(SUM(CASE WHEN provider = 'cache' THEN 1 ELSE 0 END), 0) AS cache_hits,
                      COALESCE(SUM(CASE WHEN provider = 'workers_ai' THEN 1 ELSE 0 END), 0) AS workers_ai_queries,
                      COALESCE(SUM(CASE WHEN provider = 'grounded_retrieval' THEN 1 ELSE 0 END), 0) AS retrieval_fallback_queries,
                      COALESCE(SUM(CASE WHEN feedback = 'up' THEN 1 ELSE 0 END), 0) AS thumbs_up_count,
                      COALESCE(SUM(CASE WHEN feedback = 'down' THEN 1 ELSE 0 END), 0) AS thumbs_down_count,
                      COALESCE(SUM(CASE WHEN feedback = 'down' AND COALESCE(resolution_status, 'open') != 'resolved' THEN 1 ELSE 0 END), 0) AS unresolved_thumbs_down,
                      COALESCE(SUM(CASE WHEN feedback = 'down' AND resolution_status = 'resolved' THEN 1 ELSE 0 END), 0) AS resolved_thumbs_down
                    FROM llm_logs
                    """,
                ) or {}
                total_q = int(agg.get("total_queries") or 0)
                cohere_q = int(agg.get("cohere_queries") or 0)
                cache_q = int(agg.get("cache_hits") or 0)
                non_cache_q = total_q - cache_q
                primary_rate = round((cohere_q / non_cache_q) * 100, 1) if non_cache_q > 0 else (100.0 if cache_q > 0 else 0.0)
                cache_hit_rate = round((cache_q / total_q) * 100, 1) if total_q > 0 else 0.0

                logs = await _d1_all(
                    db,
                    "SELECT id, query, reply_preview, provider, model, status, latency_ms, total_latency_ms, "
                    "input_tokens, output_tokens, total_tokens, COALESCE(tokens_saved, 0) AS tokens_saved, "
                    "cache_key, data_source, fallback_reason, "
                    "feedback, feedback_at, COALESCE(resolution_status, 'open') AS resolution_status, resolved_at, "
                    "created_at "
                    "FROM llm_logs ORDER BY created_at DESC LIMIT ?",
                    limit,
                )
                return _json_response({
                    "summary": {
                        "total_queries": total_q,
                        "total_tokens": int(agg.get("total_tokens") or 0),
                        "total_input_tokens": int(agg.get("total_input_tokens") or 0),
                        "total_output_tokens": int(agg.get("total_output_tokens") or 0),
                        "total_tokens_saved": int(agg.get("total_tokens_saved") or 0),
                        "avg_latency_ms": int(agg.get("avg_latency_ms") or 0),
                        "cohere_queries": cohere_q,
                        "cache_hits": cache_q,
                        "cache_hit_rate_pct": cache_hit_rate,
                        "workers_ai_queries": int(agg.get("workers_ai_queries") or 0),
                        "retrieval_fallback_queries": int(agg.get("retrieval_fallback_queries") or 0),
                        "primary_rate_pct": primary_rate,
                        "thumbs_up_count": int(agg.get("thumbs_up_count") or 0),
                        "thumbs_down_count": int(agg.get("thumbs_down_count") or 0),
                        "unresolved_thumbs_down": int(agg.get("unresolved_thumbs_down") or 0),
                        "resolved_thumbs_down": int(agg.get("resolved_thumbs_down") or 0),
                    },
                    "logs": logs,
                })

            if path.startswith("/api/llm-logs/") and path.endswith("/feedback") and method in ("POST", "PATCH"):
                log_id = path[len("/api/llm-logs/"):-len("/feedback")].strip("/")
                if not log_id:
                    return _json_response({"detail": "Log ID is required"}, status=400)
                body = _to_py(await request.json())
                if not isinstance(body, dict):
                    return _json_response({"detail": "Invalid JSON body"}, status=422)
                feedback_val = body.get("feedback")
                if feedback_val not in ("up", "down", None):
                    return _json_response({"detail": "Field 'feedback' must be 'up', 'down', or null"}, status=422)

                existing = await _d1_first(
                    db, "SELECT id, query, cache_key FROM llm_logs WHERE id = ?", log_id
                )
                if not existing:
                    return _json_response({"detail": f"LLM log '{log_id}' not found"}, status=404)

                now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                feedback_at = now_iso if feedback_val in ("up", "down") else None
                res_status = "open"
                await _d1_run(
                    db,
                    "UPDATE llm_logs SET feedback = ?, feedback_at = ?, resolution_status = ?, resolved_at = ? WHERE id = ?",
                    feedback_val,
                    feedback_at,
                    res_status,
                    None,
                    log_id,
                )
                # Evict disliked query from cache so repeat visitors get a fresh generation.
                if feedback_val == "down":
                    evict_key = existing.get("cache_key")
                    if not evict_key and existing.get("query"):
                        nq = _normalize_cache_query(existing["query"])
                        if nq:
                            evict_key = _cache_key_for(nq)
                    if evict_key:
                        try:
                            await _d1_run(db, "DELETE FROM chat_cache WHERE cache_key = ?", evict_key)
                        except Exception as cache_exc:
                            print("Failed to evict chat_cache:", repr(cache_exc))
                return _json_response({
                    "ok": True,
                    "id": log_id,
                    "feedback": feedback_val,
                    "feedback_at": feedback_at,
                    "resolution_status": res_status,
                    "resolved_at": None,
                })

            if path.startswith("/api/llm-logs/") and path.endswith("/resolve") and method in ("POST", "PATCH"):
                log_id = path[len("/api/llm-logs/"):-len("/resolve")].strip("/")
                if not log_id:
                    return _json_response({"detail": "Log ID is required"}, status=400)
                body = {}
                try:
                    parsed_body = _to_py(await request.json())
                    if isinstance(parsed_body, dict):
                        body = parsed_body
                except Exception:
                    body = {}
                res_status = str(body.get("resolution_status") or "resolved").strip().lower()
                if res_status not in ("resolved", "open"):
                    return _json_response({"detail": "Field 'resolution_status' must be 'resolved' or 'open'"}, status=422)

                existing = await _d1_first(
                    db, "SELECT id, feedback, feedback_at FROM llm_logs WHERE id = ?", log_id
                )
                if not existing:
                    return _json_response({"detail": f"LLM log '{log_id}' not found"}, status=404)

                resolved_at = (
                    datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                    if res_status == "resolved"
                    else None
                )
                # Preserve existing `feedback` in D1 untouched; only update developer triage fields.
                await _d1_run(
                    db,
                    "UPDATE llm_logs SET resolution_status = ?, resolved_at = ? WHERE id = ?",
                    res_status,
                    resolved_at,
                    log_id,
                )
                return _json_response({
                    "ok": True,
                    "id": log_id,
                    "feedback": existing.get("feedback"),
                    "feedback_at": existing.get("feedback_at"),
                    "resolution_status": res_status,
                    "resolved_at": resolved_at,
                })

            if path == "/api/chat" and method == "POST":
                req_start = time.perf_counter()
                body = _to_py(await request.json())
                if not isinstance(body, dict) or not str(body.get("message") or "").strip():
                    return _json_response({"detail": "Field 'message' is required"}, status=422)

                message = str(body["message"]).strip()[:2000]
                history = body.get("history") or []
                clean_history = [
                    item for item in history[-6:] if isinstance(item, dict) and item.get("content")
                ]

                norm_query = _normalize_cache_query(message)
                is_cache_eligible = _is_standalone_cacheable(norm_query, clean_history)
                query_cache_key = _cache_key_for(norm_query) if norm_query else None
                now_utc = datetime.now(timezone.utc)
                now_iso = now_utc.strftime("%Y-%m-%dT%H:%M:%SZ")

                reply: Optional[str] = None
                provider = "grounded_retrieval"
                model = "d1-grounded-retriever"
                eval_status = "backup_retrieval"
                in_tokens = 0
                out_tokens = 0
                tokens_saved = 0
                cache_hit = False
                fallback_reasons: List[str] = []
                llm_latency_ms = 0

                # Tier 0: Exact Normalized Query Cache (D1) for standalone repeat questions
                if is_cache_eligible and query_cache_key:
                    try:
                        cached_row = await _d1_first(
                            db,
                            "SELECT * FROM chat_cache WHERE cache_key = ? AND expires_at > ?",
                            query_cache_key,
                            now_iso,
                        )
                        if cached_row and cached_row.get("reply"):
                            reply = str(cached_row["reply"])
                            src_model = str(cached_row.get("source_model") or COHERE_MODEL)
                            provider = "cache"
                            model = f"cache/{src_model}"
                            eval_status = "cache_hit"
                            in_tokens = 0
                            out_tokens = 0
                            tokens_saved = int(cached_row.get("saved_input_tokens") or 0) + int(
                                cached_row.get("saved_output_tokens") or 0
                            )
                            cache_hit = True
                            llm_latency_ms = max(1, int((time.perf_counter() - req_start) * 1000))
                            await _d1_run(
                                db,
                                "UPDATE chat_cache SET hit_count = hit_count + 1 WHERE cache_key = ?",
                                query_cache_key,
                            )
                    except Exception as cache_read_exc:
                        print("Failed to read chat_cache:", repr(cache_read_exc))

                if not cache_hit:
                    about_rows = await _d1_all(db, "SELECT * FROM about LIMIT 1")
                    exp_rows = await _d1_all(db, "SELECT * FROM experience ORDER BY sort_order ASC")
                    proj_rows = await _d1_all(db, "SELECT * FROM projects WHERE status = 1 ORDER BY sort_order ASC")
                    free_rows = await _d1_all(db, "SELECT * FROM websites WHERE status = 1")
                    blog_rows = await _d1_all(db, "SELECT * FROM blogs WHERE status = 1 ORDER BY sort_order ASC")

                    data = {
                        "about": _deserialize_about(about_rows[0]) if about_rows else {},
                        "experiences": [_deserialize_experience(r) for r in exp_rows],
                        "projects": [_deserialize_project(r) for r in proj_rows],
                        "freelance": [_deserialize_freelance(r) for r in free_rows],
                        "blogs": [_deserialize_blog(r) for r in blog_rows],
                    }

                    context = _format_context(data)
                    system_prompt = (
                        "You are Ankith R Bhandary's friendly, concise AI portfolio assistant speaking on his portfolio website. "
                        "Always respond in the FIRST PERSON ('I', 'my', 'me') as Ankith when answering visitors' questions "
                        "(for example, if a visitor asks 'What projects have you built?', answer 'I have built...' rather than 'Ankith has built...'). "
                        "Answer strictly using the verified portfolio data below from the Cloudflare D1 database. "
                        "Keep answers warm, clear, and concise (2-5 sentences or crisp bullet points). "
                        "If a visitor asks for a 'secret', share an impressive real highlight from my experience or projects. "
                        "If asked about something not in the portfolio data, politely note I don't have that detail here and share my email/LinkedIn.\n\n"
                        f"PORTFOLIO DATA:\n{context}"
                    )
                    messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
                    for item in clean_history:
                        role = "assistant" if item.get("role") == "assistant" else "user"
                        messages.append({"role": role, "content": str(item["content"])})
                    messages.append({"role": "user", "content": message})

                    prompt_text = "\n".join(m["content"] for m in messages)
                    llm_start = time.perf_counter()

                    # Tier 1: Cohere Primary LLM
                    cohere_key = getattr(self.env, "COHERE_API_KEY", None)
                    if cohere_key:
                        try:
                            reply, in_tokens, out_tokens = await _call_cohere(str(cohere_key).strip(), messages)
                            provider = "cohere"
                            model = COHERE_MODEL
                            eval_status = "primary"
                        except Exception as cohere_exc:
                            fallback_reasons.append(f"cohere: {cohere_exc}")
                    else:
                        fallback_reasons.append("cohere: COHERE_API_KEY not configured")

                    # Tier 2: Cloudflare Workers AI Backup
                    if not reply:
                        ai_binding = getattr(self.env, "AI", None)
                        if ai_binding is not None:
                            try:
                                reply, in_tokens, out_tokens = await _call_workers_ai(ai_binding, messages, prompt_text)
                                provider = "workers_ai"
                                model = WORKERS_AI_MODEL
                                eval_status = "backup_llm"
                            except Exception as ai_exc:
                                fallback_reasons.append(f"workers_ai: {ai_exc}")
                        else:
                            fallback_reasons.append("workers_ai: AI binding unavailable")

                    # Tier 3: Deterministic D1 Grounded Retrieval Fallback
                    if not reply:
                        reply = _grounded_fallback_reply(message, data)
                        provider = "grounded_retrieval"
                        model = "d1-grounded-retriever"
                        eval_status = "backup_retrieval"
                        in_tokens = _estimate_tokens(message)
                        out_tokens = _estimate_tokens(reply)

                    llm_latency_ms = max(1, int((time.perf_counter() - llm_start) * 1000))

                    # Store primary Cohere reply in query cache (24h TTL)
                    if is_cache_eligible and query_cache_key and eval_status == "primary" and reply:
                        try:
                            expires_at = (now_utc + timedelta(hours=24)).strftime("%Y-%m-%dT%H:%M:%SZ")
                            await _d1_run(
                                db,
                                "INSERT INTO chat_cache (cache_key, normalized_query, original_query, reply, "
                                "source_provider, source_model, saved_input_tokens, saved_output_tokens, hit_count, created_at, expires_at) "
                                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?) "
                                "ON CONFLICT(cache_key) DO UPDATE SET reply = excluded.reply, "
                                "source_provider = excluded.source_provider, source_model = excluded.source_model, "
                                "saved_input_tokens = excluded.saved_input_tokens, saved_output_tokens = excluded.saved_output_tokens, "
                                "created_at = excluded.created_at, expires_at = excluded.expires_at",
                                query_cache_key,
                                norm_query[:500],
                                message[:500],
                                reply,
                                provider,
                                model,
                                in_tokens,
                                out_tokens,
                                now_iso,
                                expires_at,
                            )
                        except Exception as cache_write_exc:
                            print("Failed to populate chat_cache:", repr(cache_write_exc))

                total_latency_ms = max(1, int((time.perf_counter() - req_start) * 1000))
                total_tokens = in_tokens + out_tokens

                done_utc = datetime.now(timezone.utc)
                created_at = f"{done_utc.strftime('%Y-%m-%dT%H:%M:%S')}.{done_utc.microsecond // 1000:03d}Z"
                timestamp = done_utc.strftime("%I:%M %p").lstrip("0") + " UTC"
                log_id = f"log-{int(done_utc.timestamp() * 1000)}-{uuid.uuid4().hex[:6]}"
                fallback_note = "; ".join(fallback_reasons)[:400] if (eval_status not in ("primary", "cache_hit") and fallback_reasons) else None

                # Persist telemetry into Cloudflare D1 (including cache hits!)
                try:
                    await _d1_run(
                        db,
                        "INSERT INTO llm_logs (id, query, reply_preview, provider, model, status, latency_ms, "
                        "total_latency_ms, input_tokens, output_tokens, total_tokens, tokens_saved, cache_key, "
                        "data_source, fallback_reason, feedback, feedback_at, resolution_status, resolved_at, created_at) "
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        log_id,
                        message[:500],
                        reply[:400],
                        provider,
                        model,
                        eval_status,
                        llm_latency_ms,
                        total_latency_ms,
                        in_tokens,
                        out_tokens,
                        total_tokens,
                        tokens_saved,
                        query_cache_key if is_cache_eligible else None,
                        "cloudflare_d1",
                        fallback_note,
                        None,
                        None,
                        "open",
                        None,
                        created_at,
                    )
                except Exception as log_exc:
                    print("Failed to record llm_logs:", repr(log_exc))

                return _json_response({
                    "reply": reply,
                    "log_id": log_id,
                    "feedback": None,
                    "resolution_status": "open",
                    "data_source": "cloudflare_d1",
                    "mode": provider,
                    "provider": provider,
                    "model": model,
                    "status": eval_status,
                    "latency_ms": llm_latency_ms,
                    "total_latency_ms": total_latency_ms,
                    "input_tokens": in_tokens,
                    "output_tokens": out_tokens,
                    "total_tokens": total_tokens,
                    "cache_hit": cache_hit,
                    "tokens_saved": tokens_saved,
                    "timestamp": timestamp,
                })

            return _json_response({"detail": f"Route {method} {path} not found"}, status=404)
        except Exception as exc:
            return _json_response({"detail": f"Worker error: {exc}"}, status=500)
