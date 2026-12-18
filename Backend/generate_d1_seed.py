"""
Generate Cloudflare D1 schema + seed SQL (`migrations/0001_init.sql`)
directly from `build_resume_seed_payload()` in `seed_from_resume.py`.
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from seed_from_resume import build_resume_seed_payload


def _dump(model):
    return model.model_dump() if hasattr(model, "model_dump") else model.dict()


def _sql_str(val) -> str:
    if val is None:
        return "NULL"
    s = str(val).replace("'", "''")
    return f"'{s}'"


def _sql_json(val) -> str:
    return _sql_str(json.dumps(val, ensure_ascii=False))


def generate_sql() -> str:
    payload = build_resume_seed_payload()
    about = _dump(payload["about"])
    experiences = [_dump(e) for e in payload["experiences"]]
    projects = [_dump(p) for p in payload["projects"]]
    freelance = [_dump(f) for f in payload["freelance"]]
    blogs = [_dump(b) for b in payload["blogs"]]

    lines = [
        "-- Auto-generated from Ankith_R_Bhandary.docx via generate_d1_seed.py",
        "DROP TABLE IF EXISTS about;",
        "DROP TABLE IF EXISTS experience;",
        "DROP TABLE IF EXISTS projects;",
        "DROP TABLE IF EXISTS websites;",
        "DROP TABLE IF EXISTS blogs;",
        "",
        """CREATE TABLE about (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT,
  detail TEXT NOT NULL,
  short_detail TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  github_url TEXT,
  linkedin_url TEXT,
  portfolio_url TEXT,
  permanent_address TEXT,
  current_address TEXT,
  permanent_address_link TEXT,
  current_address_link TEXT,
  skills_json TEXT,
  education_json TEXT
);""",
        """CREATE TABLE experience (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  role TEXT NOT NULL,
  start_date TEXT,
  end_date TEXT,
  is_working INTEGER DEFAULT 0,
  mode TEXT,
  sort_order INTEGER DEFAULT 0,
  short_description TEXT,
  projects_json TEXT
);""",
        """CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT,
  category TEXT DEFAULT 'personal',
  company TEXT,
  metrics TEXT,
  sort_order INTEGER DEFAULT 0,
  major_tools_json TEXT,
  all_tools_json TEXT,
  short_description TEXT,
  description_json TEXT,
  contributors_json TEXT,
  status INTEGER DEFAULT 1,
  link TEXT,
  github_link TEXT
);""",
        """CREATE TABLE websites (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  area TEXT DEFAULT 'backend',
  project_status TEXT,
  major_tools_json TEXT,
  all_tools_json TEXT,
  short_description TEXT,
  description_json TEXT,
  contributors_json TEXT,
  status INTEGER DEFAULT 1,
  link TEXT
);""",
        """CREATE TABLE blogs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  platform TEXT DEFAULT 'Medium',
  url TEXT NOT NULL,
  tools_json TEXT,
  summary TEXT,
  status INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0
);""",
        """CREATE TABLE IF NOT EXISTS llm_logs (
  id TEXT PRIMARY KEY,
  query TEXT NOT NULL,
  reply_preview TEXT,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  status TEXT NOT NULL,
  latency_ms INTEGER DEFAULT 0,
  total_latency_ms INTEGER DEFAULT 0,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  data_source TEXT DEFAULT 'cloudflare_d1',
  fallback_reason TEXT,
  feedback TEXT,
  feedback_at TEXT,
  resolution_status TEXT DEFAULT 'open',
  resolved_at TEXT,
  cache_key TEXT,
  tokens_saved INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);""",
        "CREATE INDEX IF NOT EXISTS idx_llm_logs_created_at ON llm_logs(created_at DESC);",
        """CREATE TABLE IF NOT EXISTS chat_cache (
  cache_key TEXT PRIMARY KEY,
  normalized_query TEXT NOT NULL,
  original_query TEXT NOT NULL,
  reply TEXT NOT NULL,
  source_provider TEXT NOT NULL,
  source_model TEXT NOT NULL,
  saved_input_tokens INTEGER DEFAULT 0,
  saved_output_tokens INTEGER DEFAULT 0,
  hit_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);""",
        "CREATE INDEX IF NOT EXISTS idx_chat_cache_expires ON chat_cache(expires_at);",
        "",
        (
            "INSERT INTO about (id, name, role, detail, short_detail, email, phone, github_url, "
            "linkedin_url, portfolio_url, permanent_address, current_address, permanent_address_link, "
            "current_address_link, skills_json, education_json) VALUES ("
            f"'about-1', {_sql_str(about['name'])}, {_sql_str(about.get('role'))}, "
            f"{_sql_str(about['detail'])}, {_sql_str(about['short_detail'])}, "
            f"{_sql_str(about.get('email'))}, {_sql_str(about.get('phone'))}, "
            f"{_sql_str(about.get('github_url'))}, {_sql_str(about.get('linkedin_url'))}, "
            f"{_sql_str(about.get('portfolio_url'))}, {_sql_str(about.get('permanent_address'))}, "
            f"{_sql_str(about.get('current_address'))}, {_sql_str(about.get('permanent_address_link'))}, "
            f"{_sql_str(about.get('current_address_link'))}, {_sql_json(about.get('skills', {}))}, "
            f"{_sql_json(about.get('education', []))});"
        ),
    ]

    for i, exp in enumerate(experiences, 1):
        lines.append(
            "INSERT INTO experience (id, company_name, role, start_date, end_date, is_working, mode, sort_order, short_description, projects_json) VALUES ("
            f"'exp-{i}', {_sql_str(exp['company_name'])}, {_sql_str(exp['role'])}, "
            f"{_sql_str(exp.get('start_date'))}, {_sql_str(exp.get('end_date'))}, "
            f"{1 if exp.get('is_working') else 0}, {_sql_str(exp.get('mode'))}, "
            f"{exp.get('order') or i}, {_sql_str(exp.get('short_description'))}, "
            f"{_sql_json(exp.get('projects', []))});"
        )

    for i, proj in enumerate(projects, 1):
        lines.append(
            "INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ("
            f"'proj-{i}', {_sql_str(proj['name'])}, {_sql_str(proj.get('area'))}, "
            f"{_sql_str(proj.get('category', 'personal'))}, {_sql_str(proj.get('company'))}, "
            f"{_sql_str(proj.get('metrics'))}, {proj.get('order') or i}, "
            f"{_sql_json(proj.get('major_tools', []))}, {_sql_json(proj.get('all_tools', []))}, "
            f"{_sql_str(proj.get('short_description'))}, {_sql_json(proj.get('description', []))}, "
            f"{_sql_json(proj.get('contributors', {}))}, {1 if proj.get('status', True) else 0}, "
            f"{_sql_str(proj.get('link'))}, {_sql_str(proj.get('github_link'))});"
        )

    for i, item in enumerate(freelance, 1):
        lines.append(
            "INSERT INTO websites (id, company_name, area, project_status, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link) VALUES ("
            f"'free-{i}', {_sql_str(item['company_name'])}, {_sql_str(item.get('area', 'backend'))}, "
            f"{_sql_str(item.get('project_status'))}, {_sql_json(item.get('major_tools', []))}, "
            f"{_sql_json(item.get('all_tools', []))}, {_sql_str(item.get('short_description'))}, "
            f"{_sql_json(item.get('description', []))}, {_sql_json(item.get('contributors', {}))}, "
            f"{1 if item.get('status', True) else 0}, {_sql_str(item.get('link'))});"
        )

    for i, blog in enumerate(blogs, 1):
        lines.append(
            "INSERT INTO blogs (id, title, platform, url, tools_json, summary, status, sort_order) VALUES ("
            f"'blog-{i}', {_sql_str(blog['title'])}, {_sql_str(blog.get('platform', 'Medium'))}, "
            f"{_sql_str(blog['url'])}, {_sql_json(blog.get('tools', []))}, "
            f"{_sql_str(blog.get('summary'))}, {1 if blog.get('status', True) else 0}, "
            f"{blog.get('order') or i});"
        )

    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "migrations")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "0001_init.sql")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(generate_sql())
    print("Generated:", out_path)
