"""
Automated tests for Backend resume seed payload, FastAPI endpoints,
DatabaseUnavailableError handling, and MongoDB-grounded Chat service.
"""

import os
import sys
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from seed_from_resume import build_resume_seed_payload


def _dump(model):
    return model.model_dump() if hasattr(model, "model_dump") else model.dict()


def test_resume_seed_payload_validates_all_collections():
    payload = build_resume_seed_payload()

    assert payload["about"].name == "Ankith R Bhandary"
    assert payload["about"].email == "ankith15bhandary@gmail.com"
    assert len(payload["about"].education) == 2
    assert "Generative AI & Agents" in payload["about"].skills

    companies = [e.company_name for e in payload["experiences"]]
    assert companies == ["Bosch India Limited", "Prodigal AI", "Coresight Research", "Zerogram"]

    personal = [p for p in payload["projects"] if p.category == "personal"]
    professional = [p for p in payload["projects"] if p.category == "professional"]
    assert len(personal) == 3
    assert len(professional) == 6
    assert any("Travel Agent" in p.name for p in personal)
    assert any("Rice Blast" in p.name for p in personal)
    assert any("RAPTOR" in p.name for p in personal)
    assert len(payload["freelance"]) == 2
    assert len(payload["blogs"]) == 2


def test_api_endpoints_and_chat_with_seeded_data():
    payload = build_resume_seed_payload()
    about_dict = {**_dump(payload["about"]), "id": "about-1"}
    exp_dicts = [{**_dump(e), "id": f"exp-{i}"} for i, e in enumerate(payload["experiences"], 1)]
    proj_dicts = [{**_dump(p), "id": f"proj-{i}"} for i, p in enumerate(payload["projects"], 1)]
    freelance_dicts = [{**_dump(f), "id": f"free-{i}"} for i, f in enumerate(payload["freelance"], 1)]
    blog_dicts = [{**_dump(b), "id": f"blog-{i}"} for i, b in enumerate(payload["blogs"], 1)]

    with (
        patch("services.chat_service.get_all_about", new=AsyncMock(return_value=[about_dict])),
        patch("services.chat_service.get_all_experience", new=AsyncMock(return_value=exp_dicts)),
        patch("services.chat_service.get_all_projects", new=AsyncMock(return_value=proj_dicts)),
        patch("services.chat_service.get_all_freelance", new=AsyncMock(return_value=freelance_dicts)),
        patch("services.chat_service.get_all_blogs", new=AsyncMock(return_value=blog_dicts)),
        patch("services.chat_service._generate_with_llm", new=AsyncMock(return_value=(None, None))),
        patch("api.about.get_all_about", new=AsyncMock(return_value=[about_dict])),
        patch("api.experience.get_all_experience", new=AsyncMock(return_value=exp_dicts)),
        patch("api.projects.get_all_projects", new=AsyncMock(return_value=proj_dicts)),
        patch("api.freelance.get_all_freelance", new=AsyncMock(return_value=freelance_dicts)),
        patch("api.blogs.get_all_blogs", new=AsyncMock(return_value=blog_dicts)),
    ):
        client = TestClient(app)

        assert client.get("/").status_code == 200
        assert client.get("/api/about").json()[0]["name"] == "Ankith R Bhandary"
        assert len(client.get("/api/experience").json()) == 4
        assert len(client.get("/api/projects").json()) == 9
        assert len(client.get("/api/freelance").json()) == 2
        assert len(client.get("/api/blogs").json()) == 2

        chat_skills = client.post("/api/chat", json={"message": "Tell me about your skills.", "history": []})
        assert chat_skills.status_code == 200
        data_skills = chat_skills.json()
        assert data_skills["data_source"] == "mongodb"
        assert "my technical skill set" in data_skills["reply"]
        assert "LangGraph" in data_skills["reply"]
        assert "FastAPI" in data_skills["reply"]

        chat_exp = client.post("/api/chat", json={"message": "Tell me about your experience at Zerogram.", "history": []})
        assert chat_exp.status_code == 200
        assert "I worked" in chat_exp.json()["reply"]
        assert "Zerogram" in chat_exp.json()["reply"]
        assert "Agentic AI Assistant" in chat_exp.json()["reply"]

        chat_proj = client.post("/api/chat", json={"message": "What personal projects have you built?", "history": []})
        assert chat_proj.status_code == 200
        assert "I have built" in chat_proj.json()["reply"]
        assert "Travel Agent" in chat_proj.json()["reply"]
        assert "Rice Blast" in chat_proj.json()["reply"]


def test_lifespan_and_endpoints_when_database_disconnected():
    with (
        patch("db.database.AsyncIOMotorClient", side_effect=RuntimeError("DNS NXDOMAIN test")),
        patch("services.chat_service._generate_with_llm", new=AsyncMock(return_value=(None, None))),
        TestClient(app) as client,
    ):
        health_res = client.get("/api/health")
        assert health_res.status_code == 200
        assert health_res.json()["database"].startswith("disconnected")

        # Endpoints requiring MongoDB return clean JSON 503 instead of crashing with 500
        about_res = client.get("/api/about")
        assert about_res.status_code == 503
        assert "MongoDB is currently unavailable" in about_res.json()["detail"]

        # Chat endpoint gracefully falls back to parsed resume data when MongoDB is disconnected
        chat_res = client.post("/api/chat", json={"message": "Tell me about your skills.", "history": []})
        assert chat_res.status_code == 200
        chat_json = chat_res.json()
        assert chat_json["data_source"] == "resume_fallback"
        assert chat_json["provider"] == "grounded_retrieval"
        assert chat_json["status"] == "backup_retrieval"
        assert "LangGraph" in chat_json["reply"]


def test_llm_eval_and_cohere_telemetry():
    payload = build_resume_seed_payload()
    about_dict = {**_dump(payload["about"]), "id": "about-1"}
    exp_dicts = [{**_dump(e), "id": f"exp-{i}"} for i, e in enumerate(payload["experiences"], 1)]
    proj_dicts = [{**_dump(p), "id": f"proj-{i}"} for i, p in enumerate(payload["projects"], 1)]
    freelance_dicts = [{**_dump(f), "id": f"free-{i}"} for i, f in enumerate(payload["freelance"], 1)]
    blog_dicts = [{**_dump(b), "id": f"blog-{i}"} for i, b in enumerate(payload["blogs"], 1)]

    recorded_logs = []

    class FakeCursor:
        def __init__(self, docs):
            self._docs = list(docs)

        def sort(self, key, direction):
            reverse = direction < 0
            self._docs.sort(key=lambda d: d.get(key, ""), reverse=reverse)
            return self

        def limit(self, n):
            self._docs = self._docs[:n]
            return self

        async def to_list(self, length=1000):
            return self._docs[:length]

    class FakeCollection:
        def __init__(self, store):
            self._store = store

        async def insert_one(self, doc):
            self._store.append(doc)

        def find(self, _filter):
            return FakeCursor(self._store)

        async def find_one(self, query):
            for doc in self._store:
                matched = True
                for k, v in query.items():
                    if isinstance(v, dict) and "$gt" in v:
                        if not (str(doc.get(k) or "") > str(v["$gt"])):
                            matched = False
                            break
                    elif doc.get(k) != v:
                        matched = False
                        break
                if matched:
                    return doc
            return None

        async def update_one(self, query, update, upsert=False):
            doc = await self.find_one(query)
            if doc is None and upsert:
                doc = dict(query)
                self._store.append(doc)
            if doc is not None:
                if "$set" in update:
                    doc.update(update["$set"])
                if "$inc" in update:
                    for k, inc_val in update["$inc"].items():
                        doc[k] = int(doc.get(k) or 0) + inc_val

        async def delete_one(self, query):
            for idx, doc in enumerate(self._store):
                if all(doc.get(k) == v for k, v in query.items()):
                    self._store.pop(idx)
                    return

    cache_store = []
    fake_db = {
        "llm_logs": FakeCollection(recorded_logs),
        "chat_cache": FakeCollection(cache_store),
    }

    cohere_mock = AsyncMock(
        return_value=("I specialize in Generative AI, LangGraph, and FastAPI.", 310, 18, "command-a-03-2025")
    )

    with (
        patch("services.chat_service.get_all_about", new=AsyncMock(return_value=[about_dict])),
        patch("services.chat_service.get_all_experience", new=AsyncMock(return_value=exp_dicts)),
        patch("services.chat_service.get_all_projects", new=AsyncMock(return_value=proj_dicts)),
        patch("services.chat_service.get_all_freelance", new=AsyncMock(return_value=freelance_dicts)),
        patch("services.chat_service.get_all_blogs", new=AsyncMock(return_value=blog_dicts)),
        patch("services.chat_service.get_database", return_value=fake_db),
        patch("services.chat_service._try_cohere", new=cohere_mock),
    ):
        client = TestClient(app)
        chat_res = client.post("/api/chat", json={"message": "What skills do you have?", "history": []})
        assert chat_res.status_code == 200
        chat_json = chat_res.json()
        log_id = chat_json["log_id"]
        assert log_id
        assert chat_json["provider"] == "cohere"
        assert chat_json["model"] == "command-a-03-2025"
        assert chat_json["status"] == "primary"
        assert chat_json["cache_hit"] is False
        assert chat_json["input_tokens"] == 310
        assert chat_json["output_tokens"] == 18
        assert chat_json["total_tokens"] == 328
        assert chat_json["latency_ms"] >= 1
        assert cohere_mock.await_count == 1

        # Repeat normalized query ("what skills do you have") -> must hit cache with 0 billed tokens
        cached_res = client.post("/api/chat", json={"message": "  what skills do you have  ", "history": []})
        assert cached_res.status_code == 200
        cached_json = cached_res.json()
        cached_log_id = cached_json["log_id"]
        assert cached_json["provider"] == "cache"
        assert cached_json["status"] == "cache_hit"
        assert cached_json["cache_hit"] is True
        assert cached_json["total_tokens"] == 0
        assert cached_json["tokens_saved"] == 328
        assert cohere_mock.await_count == 1

        # Visitor clicks thumbs down on the cached answer -> evicts cache entry
        fb_res = client.post(f"/api/llm-logs/{cached_log_id}/feedback", json={"feedback": "down"})
        assert fb_res.status_code == 200
        assert fb_res.json()["feedback"] == "down"
        assert len(cache_store) == 0

        eval_res = client.get("/api/llm-eval?limit=10")
        assert eval_res.status_code == 200
        eval_json = eval_res.json()
        assert eval_json["summary"]["total_queries"] == 2
        assert eval_json["summary"]["cohere_queries"] == 1
        assert eval_json["summary"]["cache_hits"] == 1
        assert eval_json["summary"]["cache_hit_rate_pct"] == 50.0
        assert eval_json["summary"]["total_tokens"] == 328
        assert eval_json["summary"]["total_tokens_saved"] == 328
        assert eval_json["summary"]["primary_rate_pct"] == 100.0
        assert eval_json["summary"]["thumbs_down_count"] == 1
        assert eval_json["summary"]["unresolved_thumbs_down"] == 1
        assert eval_json["summary"]["resolved_thumbs_down"] == 0

        # Developer marks the thumbs-down query resolved/considered for development:
        # unresolved_thumbs_down must drop to 0, while DB feedback MUST stay "down"!
        resolve_res = client.post(f"/api/llm-logs/{cached_log_id}/resolve", json={"resolution_status": "resolved"})
        assert resolve_res.status_code == 200
        assert resolve_res.json()["feedback"] == "down"
        assert resolve_res.json()["resolution_status"] == "resolved"

        eval_after = client.get("/api/llm-eval?limit=10").json()
        assert eval_after["summary"]["thumbs_down_count"] == 1
        assert eval_after["summary"]["unresolved_thumbs_down"] == 0
        assert eval_after["summary"]["resolved_thumbs_down"] == 1
        resolved_entry = next(l for l in eval_after["logs"] if l["id"] == cached_log_id)
        assert resolved_entry["feedback"] == "down"
        assert resolved_entry["resolution_status"] == "resolved"

        # Next ask after eviction runs Cohere again
        refresh_res = client.post("/api/chat", json={"message": "What skills do you have?", "history": []})
        assert refresh_res.status_code == 200
        assert refresh_res.json()["cache_hit"] is False
        assert cohere_mock.await_count == 2
