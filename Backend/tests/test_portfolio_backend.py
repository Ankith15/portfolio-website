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
    assert companies == ["Bosch India Limited", "Coresight Research", "Zerogram"]

    personal = [p for p in payload["projects"] if p.category == "personal"]
    professional = [p for p in payload["projects"] if p.category == "professional"]
    assert len(personal) == 2
    assert len(professional) == 6
    assert any("Travel Agent" in p.name for p in personal)
    assert any("Rice Blast" in p.name for p in personal)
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
        assert len(client.get("/api/experience").json()) == 3
        assert len(client.get("/api/projects").json()) == 8
        assert len(client.get("/api/freelance").json()) == 2
        assert len(client.get("/api/blogs").json()) == 2

        chat_skills = client.post("/api/chat", json={"message": "Tell me about my skills.", "history": []})
        assert chat_skills.status_code == 200
        data_skills = chat_skills.json()
        assert data_skills["data_source"] == "mongodb"
        assert "LangGraph" in data_skills["reply"]
        assert "FastAPI" in data_skills["reply"]

        chat_exp = client.post("/api/chat", json={"message": "Tell me about my experience at Zerogram.", "history": []})
        assert chat_exp.status_code == 200
        assert "Zerogram" in chat_exp.json()["reply"]
        assert "Agentic AI Assistant" in chat_exp.json()["reply"]

        chat_proj = client.post("/api/chat", json={"message": "What personal projects have I built?", "history": []})
        assert chat_proj.status_code == 200
        assert "Travel Agent" in chat_proj.json()["reply"]
        assert "Rice Blast" in chat_proj.json()["reply"]


def test_lifespan_and_endpoints_when_database_disconnected():
    with (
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
        chat_res = client.post("/api/chat", json={"message": "Tell me about my skills.", "history": []})
        assert chat_res.status_code == 200
        chat_json = chat_res.json()
        assert chat_json["data_source"] == "resume_fallback"
        assert "LangGraph" in chat_json["reply"]
