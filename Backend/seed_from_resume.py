"""
Seed / Update MongoDB Atlas 'portfolio' database from the latest resume documents
(`Ankith_R_Bhandary.docx`, `Ankith_R_Bhandary.pdf`, `Ankith_Resume.docx`) while
preserving rich portfolio entries (`RAPTOR`, `Kalpana Tourist`, `Prodigal AI`,
detailed project write-ups, and GitHub contributor metadata).

Usage:
    python seed_from_resume.py
"""

import asyncio
import os
import sys
from typing import Dict, Any, List

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from db.database import connect_to_mongo, close_mongo_connection, require_database
from schemas.about_schema import AboutItemCreate
from schemas.experiance_schema import ExperienceCreate, Projects as ExperienceProject
from schemas.personnel_projects import ProjectCreate
from schemas.freelance_schema import FreelanceCreate
from schemas.blog_schema import BlogCreate


def build_resume_seed_payload() -> Dict[str, Any]:
    """Structured portfolio payload merging Ankith_R_Bhandary.docx with portfolio DB details."""
    about_doc = AboutItemCreate(
        name="Ankith R Bhandary",
        role="AI Engineer",
        short_detail=(
            "I'm an AI Engineer at Zerogram with 1.5+ years of production experience designing "
            "agentic AI systems, scalable FastAPI backend architectures, and enterprise data "
            "platforms for industrial asset and energy management."
        ),
        detail=(
            "AI Engineer with 1.5+ years of production experience designing agentic AI systems, "
            "scalable FastAPI backend architectures, and enterprise data platforms for industrial "
            "asset and energy management. Specializes in autonomous Text-to-SQL copilots, "
            "multi-node LangGraph state machines, semantic caching with Redis Vector Search, and "
            "end-to-end database design with PostgreSQL. Delivers containerized microservices to "
            "Azure via CI/CD pipelines with strict multi-tenant RBAC enforcement."
        ),
        email="ankith15bhandary@gmail.com",
        phone="7619121233",
        github_url="https://github.com/Ankith15",
        linkedin_url="http://www.linkedin.com/in/ankith-bhandary-642918240",
        portfolio_url="https://ankith15.github.io/Portfolio_website/",
        current_address="Bangalore / Udupi, India",
        permanent_address="Mangalore, Karnataka, India",
        skills={
            "Programming Languages": ["Python", "SQL", "R"],
            "Generative AI & Agents": [
                "LangGraph",
                "LangChain",
                "Multi-Agent Systems",
                "LLM APIs",
                "Hugging Face",
                "FAISS",
                "Pinecone",
            ],
            "Machine Learning & Data": [
                "PyTorch",
                "TensorFlow",
                "Scikit-learn",
                "Pandas",
                "NumPy",
                "OpenCV",
                "XGBoost",
            ],
            "Backend & Web Development": [
                "FastAPI",
                "Flask",
                "Streamlit",
                "SQLAlchemy",
                "Pydantic",
                "Redis (Caching)",
            ],
            "Databases": ["PostgreSQL", "MongoDB Atlas", "MySQL"],
            "Cloud & DevOps": [
                "Azure (App Service, ACR, Pipelines CI/CD, Repos)",
                "Docker",
                "Cloudflare",
                "Git",
            ],
            "Business Intelligence": ["Power BI", "Excel", "Tableau"],
        },
        education=[
            {
                "degree": "MSc Data Science",
                "institution": "Jain University",
                "location": "Bangalore, India",
                "period": "2022 – 2024",
            },
            {
                "degree": "BSc (Economics, Statistics & Mathematics)",
                "institution": "St Aloysius College Mangalore",
                "location": "Mangalore, Karnataka",
                "period": "2019 – 2022",
            },
        ],
    )

    experiences: List[ExperienceCreate] = [
        ExperienceCreate(
            company_name="Bosch India Limited",
            role="Data Analyst Intern",
            start_date="Dec 2023",
            end_date="Feb 2024",
            is_working=False,
            mode="Onsite",
            order=1,
            short_description=(
                "Performed EDA, preprocessing, and ML model development for a Feed Pump project "
                "achieving 98% accuracy, and built Power BI dashboards for Calibration VT Analysis "
                "and assembly-station pump production tracking."
            ),
            projects=[
                ExperienceProject(
                    name="Feed Pump Fault Detection",
                    area="Machine Learning and Predictive Analytics",
                    major_tools=["Python", "Scikit-learn", "NumPy", "Pandas"],
                    all_tools=["Python", "NumPy", "Pandas", "Seaborn", "Matplotlib", "Scikit-learn"],
                    short_description="Built an ML model with 98% accuracy predicting final-stage Feed Pump outcomes.",
                    description=[
                        "Utilized Python (NumPy, Pandas, Seaborn, Matplotlib) for exploratory data analysis (EDA).",
                        "Built a machine learning model with 98% accuracy to predict final-stage outcomes, optimizing the production process.",
                    ],
                    status=True,
                ),
                ExperienceProject(
                    name="Calibration VT Analysis Dashboard",
                    area="Manufacturing Analytics & BI",
                    major_tools=["Power BI", "Excel"],
                    all_tools=["Power BI", "Excel", "Python"],
                    short_description="Developed a Power BI dashboard to analyze and improve calibration efficiency in Fuel Injection Pump testing.",
                    description=[
                        "Performed data preprocessing and developed a Power BI dashboard to analyze and improve calibration efficiency in Fuel Injection Pump testing.",
                    ],
                    status=True,
                ),
                ExperienceProject(
                    name="Pump Production Tracking Dashboard",
                    area="Manufacturing Analytics & BI",
                    major_tools=["Power BI", "Excel"],
                    all_tools=["Power BI", "Excel"],
                    short_description="Power BI station tracking dashboard across 7–8 assembly stations using barcodes and rework status indicators.",
                    description=[
                        "Tracked individual pump production across 7–8 assembly stations using serial numbers and barcodes with conditional status indicators.",
                    ],
                    status=True,
                ),
            ],
        ),
        ExperienceCreate(
            company_name="Prodigal AI",
            role="Agentic AI Intern",
            start_date="Feb 2025",
            end_date="Jun 2025",
            is_working=False,
            mode="Remote",
            order=2,
            short_description=(
                "Developed LLM-powered Q&A and PDF RAG systems implementing Simple RAG, Advanced RAG "
                "reranking, and Cache RAG with source tracking and structured workflows."
            ),
            projects=[
                ExperienceProject(
                    name="AI Question-Answering System",
                    area="Generative AI & Retrieval QA",
                    major_tools=["LLMs", "Python"],
                    all_tools=["LLMs", "Python", "Retrieval QA", "Web Data Extraction"],
                    short_description="Built an LLM-powered chatbot extracting structured website info to automate FAQ customer support.",
                    description=[
                        "Developed an LLM-powered question answering system extracting and structuring company website content for instant customer responses.",
                    ],
                    status=True,
                ),
                ExperienceProject(
                    name="PDF-Based RAG System",
                    area="Retrieval-Augmented Generation",
                    major_tools=["LLMs", "RAG", "Python"],
                    all_tools=["LLMs", "Python", "Simple RAG", "Advanced RAG", "Cache RAG", "Source Tracking"],
                    short_description="Implemented Simple RAG, Advanced RAG, and Cache RAG over PDFs with source tracking.",
                    description=[
                        "Built a PDF-based RAG system using Simple RAG, Advanced RAG for ranking, and Cache RAG to accelerate repeated queries and reduce costs.",
                    ],
                    status=True,
                ),
            ],
        ),
        ExperienceCreate(
            company_name="Coresight Research",
            role="Data Executive",
            start_date="Jun 2025",
            end_date="Oct 2025",
            is_working=False,
            mode="Hybrid",
            order=3,
            short_description=(
                "Built an automated CPG sales forecast evaluation system covering 85 CPG segments "
                "using Python and created Tableau executive dashboards."
            ),
            projects=[
                ExperienceProject(
                    name="CPG Sales Forecast & Analytics System",
                    area="Forecasting & BI",
                    major_tools=["Python", "Tableau", "Forecasting"],
                    all_tools=["Python", "Tableau", "Excel", "Statistical Forecasting", "YoY Analysis"],
                    short_description="Compared model-predicted vs actual weekly sales across 85 CPG segments.",
                    description=[
                        "Designed and implemented a CPG sales forecast system to compare model-predicted vs actual weekly sales covering 85 CPG segments using Python.",
                        "Automated accuracy tracking, YoY growth analysis, and residual error computation, generating multi-level reports.",
                        "Created Tableau dashboards to map trends, visualize key insights, and forecast future revenues.",
                    ],
                    status=True,
                ),
            ],
        ),
        ExperienceCreate(
            company_name="Zerogram",
            role="AI Engineer",
            start_date="Oct 2025",
            end_date="Present",
            is_working=True,
            mode="Onsite",
            order=4,
            short_description=(
                "Designing agentic LangGraph AI assistants, PWA asset audit workflows, ML churn models, "
                "and scalable FastAPI + PostgreSQL + Redis microservices deployed to Azure."
            ),
            projects=[
                ExperienceProject(
                    name="Agentic AI Assistant (LangGraph & Azure)",
                    area="GenAI & Agentic AI",
                    major_tools=["LangGraph", "FastAPI", "PostgreSQL", "Redis"],
                    all_tools=["LangGraph", "FastAPI", "PostgreSQL", "Redis", "Docker", "Azure App Service", "Azure Pipelines"],
                    short_description="Multi-tool LangGraph AI assistant for natural language enterprise DB querying, cutting reporting turnaround by 80%.",
                    description=[
                        "Built an agentic multi-tool AI assistant using LangGraph to enable natural language querying across enterprise databases, cutting ad-hoc reporting turnaround by 80%.",
                        "Engineered Redis semantic caching, tenant RBAC guardrails, and containerized deployment to Azure App Service via Azure Pipelines.",
                    ],
                    status=True,
                ),
                ExperienceProject(
                    name="PWA for Asset Audit",
                    area="Full-Stack & Multimodal AI",
                    major_tools=["FastAPI", "PWA", "Image Feature Extraction", "Voice-to-Text"],
                    all_tools=["FastAPI", "PWA", "Computer Vision", "Voice-to-Text", "PostgreSQL"],
                    short_description="Led a team of 3 to build a PWA for asset audits with AI image feature extraction and voice-to-text.",
                    description=[
                        "Led a team of 3 in designing and developing a Progressive Web Application (PWA) for asset audits.",
                        "Worked on overall application architecture and backend design, and developed AI-based image feature extraction and voice-to-text features.",
                    ],
                    status=True,
                ),
                ExperienceProject(
                    name="Customer Churn Prediction",
                    area="Machine Learning",
                    major_tools=["Python", "Scikit-learn", "XGBoost"],
                    all_tools=["Python", "Scikit-learn", "XGBoost", "EDA", "Feature Engineering"],
                    short_description="ML churn prediction model evaluated with Precision, Recall, F1-score, and ROC-AUC.",
                    description=[
                        "Developed a machine learning model to predict customer churn using historical customer data, performing EDA, feature engineering, and model optimization.",
                        "Evaluated model performance using Precision, Recall, F1-score, and ROC-AUC to support retention strategies.",
                    ],
                    status=True,
                ),
                ExperienceProject(
                    name="Asset & Energy Management Backend",
                    area="Backend Architecture",
                    major_tools=["FastAPI", "PostgreSQL", "Redis", "Azure CI/CD"],
                    all_tools=["FastAPI", "SQLAlchemy", "Alembic", "PostgreSQL", "Redis", "Docker", "Azure CI/CD", "RBAC"],
                    short_description="Async REST microservices for 1,500+ assets and real-time smart meter feeds with Redis caching and RBAC.",
                    description=[
                        "Developed asynchronous REST microservices for 1,500+ assets and real-time smart meter feeds, implementing Redis caching for sub-second query latency.",
                        "Implemented PostgreSQL time-series data management, bulk ingestion pipelines, hierarchical multi-tenant RBAC, and automated Azure deployments using Docker and CI/CD.",
                    ],
                    status=True,
                ),
            ],
        ),
    ]

    projects: List[ProjectCreate] = [
        # Professional Projects (from Work Experience)
        ProjectCreate(
            name="Agentic AI Assistant (LangGraph & Azure)",
            area="Agentic AI & LLMs",
            category="professional",
            company="Zerogram",
            metrics="80% faster ad-hoc reporting",
            order=1,
            major_tools=["LangGraph", "FastAPI", "Docker", "Azure App Service", "Azure Pipelines"],
            all_tools=["LangGraph", "Python", "FastAPI", "Redis", "Text-to-SQL", "Docker", "Azure App Service", "Azure Pipelines"],
            short_description=(
                "Built an agentic multi-tool AI assistant using LangGraph to enable natural language "
                "querying across enterprise databases, cutting ad-hoc reporting turnaround by 80%."
            ),
            description=[
                "Built an agentic multi-tool AI assistant using LangGraph for natural language querying across enterprise databases.",
                "Cut ad-hoc reporting turnaround by 80% with Redis caching and multi-tenant guardrails.",
                "Containerized with Docker and deployed to Azure App Service via Azure Pipelines.",
            ],
            status=True,
        ),
        ProjectCreate(
            name="Asset & Energy Management Backend",
            area="Backend Architecture",
            category="professional",
            company="Zerogram",
            metrics="1,500+ assets • Sub-second latency",
            order=2,
            major_tools=["FastAPI", "PostgreSQL", "Redis", "Docker", "Azure CI/CD"],
            all_tools=["FastAPI", "SQLAlchemy", "PostgreSQL", "Redis", "Multi-Tenant RBAC", "Docker", "Azure CI/CD"],
            short_description=(
                "Asynchronous REST microservices for 1,500+ assets and real-time smart meter feeds "
                "with Redis caching, PostgreSQL time-series data management, and hierarchical RBAC."
            ),
            description=[
                "Developed asynchronous REST microservices for 1,500+ assets and real-time smart meter feeds.",
                "Implemented Redis caching for sub-second query latency and PostgreSQL time-series data management.",
                "Built bulk ingestion pipelines, hierarchical multi-tenant RBAC, and automated Azure CI/CD deployments.",
            ],
            status=True,
        ),
        ProjectCreate(
            name="PWA for Asset Audit",
            area="Full-Stack & Multimodal AI",
            category="professional",
            company="Zerogram",
            metrics="Led team of 3",
            order=3,
            major_tools=["FastAPI", "PWA", "Image Extraction", "Voice-to-Text"],
            all_tools=["FastAPI", "PWA", "AI Image Feature Extraction", "Voice-to-Text", "PostgreSQL"],
            short_description=(
                "Led a team of 3 to design and build a Progressive Web Application for asset audits "
                "with AI-based image feature extraction and voice-to-text capture."
            ),
            description=[
                "Led a team of 3 in designing and developing a Progressive Web Application (PWA) for asset audits.",
                "Architected application and backend design with AI image feature extraction and voice-to-text workflows.",
            ],
            status=True,
        ),
        ProjectCreate(
            name="Customer Churn Prediction",
            area="Machine Learning",
            category="professional",
            company="Zerogram",
            metrics="Precision, Recall, F1 & ROC-AUC",
            order=4,
            major_tools=["Python", "Scikit-learn", "XGBoost", "EDA"],
            all_tools=["Python", "Scikit-learn", "XGBoost", "Feature Engineering", "ROC-AUC"],
            short_description=(
                "Developed customer churn prediction models with EDA, feature engineering, and model "
                "optimization evaluated on Precision, Recall, F1-score, and ROC-AUC."
            ),
            description=[
                "Performed EDA, feature engineering, and model optimization for customer churn prediction using Scikit-learn and XGBoost.",
                "Evaluated models using Precision, Recall, F1-score, and ROC-AUC to support retention strategies.",
            ],
            status=True,
        ),
        ProjectCreate(
            name="CPG Sales Forecast System",
            area="Predictive Analytics",
            category="professional",
            company="Coresight Research",
            metrics="85 CPG segments covered",
            order=5,
            major_tools=["Python", "Tableau", "Time-Series", "YoY Analysis"],
            all_tools=["Python", "Tableau", "Excel", "Statistical Forecasting", "Residual Error Computation"],
            short_description=(
                "Automated CPG sales forecast system comparing model-predicted vs actual weekly sales "
                "across 85 segments with accuracy tracking, YoY growth, and Tableau dashboards."
            ),
            description=[
                "Designed and implemented a CPG sales forecast system covering 85 CPG segments using Python.",
                "Automated accuracy tracking, YoY growth analysis, and residual error computation with Tableau dashboards.",
            ],
            status=True,
        ),
        ProjectCreate(
            name="Feed Pump ML & Calibration Analysis",
            area="Industrial ML & BI",
            category="professional",
            company="Bosch India Limited",
            metrics="98% Model Accuracy",
            order=6,
            major_tools=["Python", "NumPy", "Pandas", "Power BI", "Seaborn"],
            all_tools=["Python", "NumPy", "Pandas", "Seaborn", "Matplotlib", "Power BI", "Excel"],
            short_description=(
                "Built an ML model with 98% accuracy for Feed Pump final-stage outcomes and created "
                "Power BI dashboards for Calibration VT Analysis and assembly-station tracking."
            ),
            description=[
                "Performed EDA with NumPy, Pandas, Seaborn, and Matplotlib and built a 98% accurate ML model.",
                "Developed Power BI dashboards for Calibration VT Analysis and multi-station pump production tracking.",
            ],
            status=True,
        ),
        # Personal Projects (Resume + MongoDB portfolio)
        ProjectCreate(
            name="AI Powered Travel Agent (Using Agentic AI)",
            area="Agentic AI & LLMs",
            category="personal",
            metrics="Live Bus, Train, Flight & Hotel Agents",
            order=1,
            major_tools=["LangChain", "Selenium", "Groq (Qwen-2.5-32B)", "Cohere API", "Streamlit"],
            all_tools=["Python", "LangChain", "Multi-Agent Systems", "Streamlit", "Selenium", "Groq API", "Cohere API"],
            short_description=(
                "AI-powered travel planner providing real-time bus, train, flight, and hotel details "
                "across India using modular LangChain agents, Selenium scraping, Groq, and Cohere."
            ),
            description=[
                "Developed an AI-powered travel planner providing real-time information for buses, trains, flights, and hotels across India.",
                "Implemented LangChain-based modular agents for ticket search, hotel booking, and travel recommendations using live data.",
                "Built an interactive Streamlit interface with automated Selenium data collection and Groq + Cohere APIs.",
            ],
            contributors={"Abhay Bisht": "https://github.com/AbhayBisht0801"},
            github_link="https://github.com/AbhayBisht0801/Travel-agent",
            link="https://github.com/AbhayBisht0801/Travel-agent",
            status=True,
        ),
        ProjectCreate(
            name="Rice Blast Disease Detection System",
            area="Computer Vision & Deep Learning",
            category="personal",
            metrics="95% Test Accuracy • DenseNet121 + MLflow",
            order=2,
            major_tools=["TensorFlow", "Keras", "DenseNet121", "OpenCV", "Streamlit", "MLflow"],
            all_tools=["Python", "TensorFlow", "Keras", "DenseNet121", "OpenCV", "ImageDataGenerator", "Streamlit", "MLflow"],
            short_description=(
                "Rice plant disease classification using transfer learning with DenseNet121 in TensorFlow/Keras "
                "(95% test accuracy), OpenCV preprocessing, MLflow tracking, and Streamlit real-time inference."
            ),
            description=[
                "Developed a rice plant disease classification system using transfer learning with DenseNet121 in TensorFlow and Keras achieving 95% accuracy.",
                "Applied image preprocessing and augmentation using OpenCV and ImageDataGenerator.",
                "Deployed via a Streamlit web application with MLflow experiment tracking.",
            ],
            contributors={"Dhanush Bhandary": "https://github.com/dhanush01bhandary"},
            github_link="https://github.com/Ankith15/Rice_leaf_disease",
            link="https://github.com/Ankith15/Rice_leaf_disease",
            status=True,
        ),
        ProjectCreate(
            name="RAPTOR: Hierarchical RAG & Textbook Knowledge Mining",
            area="NLP & Advanced RAG",
            category="personal",
            metrics="GMM Clustering + BART Tree Index",
            order=3,
            major_tools=["Hugging Face (BART)", "SentenceTransformers", "GMM", "Milvus Vector DB", "PyTorch"],
            all_tools=["Python", "PyTorch", "Transformers", "BART", "SentenceTransformers", "Scikit-learn", "Milvus Vector DB", "NLTK"],
            short_description=(
                "Implemented a RAPTOR hierarchical document indexing and retrieval pipeline clustering dense "
                "text embeddings via Gaussian Mixture Models and summarizing with BART for Milvus indexing."
            ),
            description=[
                "Built an ingestion pipeline extracting PDF textbooks and encoding sentences with all-MiniLM-L6-v2.",
                "Applied Gaussian Mixture Models (GMM) to cluster embeddings and generated multi-level summaries with BART.",
                "Indexed hierarchical summaries into Milvus Vector DB for multi-abstraction semantic retrieval.",
            ],
            github_link="https://github.com/Ankith15/ML_NLP_projects/tree/main/Textbook_Mining",
            link="https://github.com/Ankith15/ML_NLP_projects/tree/main/Textbook_Mining",
            status=True,
        ),
    ]

    freelance_items: List[FreelanceCreate] = [
        FreelanceCreate(
            company_name="kalpanatourist.com",
            area="backend",
            project_status="Live",
            major_tools=["FastAPI", "MongoDB Atlas", "Cloudinary", "Cloudflare", "Python"],
            all_tools=["FastAPI", "Python", "MongoDB Atlas", "Motor", "Cloudinary", "Cloudflare", "JWT", "Pytest"],
            short_description=(
                "Production-grade asynchronous travel and tourism backend using FastAPI, MongoDB Atlas, "
                "Cloudinary media pipeline, JWT auth, and Cloudflare edge caching."
            ),
            description=[
                "Engineered an asynchronous RESTful backend for Kalpana Tourist covering tour packages, hotels, and bookings.",
                "Integrated Cloudinary media uploads, JWT admin auth, and Cloudflare SSL/TLS & caching for kalpanatourist.com.",
            ],
            link="https://kalpanatourist.com",
            status=True,
        ),
        FreelanceCreate(
            company_name="Client Project (Under Development)",
            area="backend",
            project_status="In Development",
            major_tools=["FastAPI", "Celery", "Redis", "PostgreSQL"],
            all_tools=["FastAPI", "Celery", "Redis", "PostgreSQL"],
            short_description="Asynchronous client backend system under active development.",
            description=["Building asynchronous task-queue and REST backend services with FastAPI, Celery, Redis, and PostgreSQL."],
            link="https://kalpanatourist.com",
            status=True,
        ),
    ]

    blogs: List[BlogCreate] = [
        BlogCreate(
            title="Breaking Down ‘Attention Is All You Need’: A Deep Dive into Transformers",
            platform="Medium",
            url="https://medium.com/@ankith15bhandary/breaking-down-attention-is-all-you-need-a-deep-dive-into-transformers-148b58cdc067?sharedUserId=ankith15bhandary",
            tools=["PyTorch", "Transformers", "Deep Learning"],
            summary="Deep dive into the Transformer architecture and self-attention mechanism.",
            status=True,
            order=1,
        ),
        BlogCreate(
            title="Unlocking the Power of RAG: Simple, Advanced, and Cache RAG",
            platform="Medium",
            url="https://medium.com/@ankith15bhandary/unlocking-the-power-of-rag-simple-advanced-and-cache-rag-c883ba5b0f87?sharedUserId=ankith15bhandary",
            tools=["Python", "LangChain", "Vector DBs", "RAG"],
            summary="Practical exploration of Simple RAG, Advanced RAG reranking, and semantic Cache RAG patterns.",
            status=True,
            order=2,
        ),
    ]

    return {
        "about": about_doc,
        "experiences": experiences,
        "projects": projects,
        "freelance": freelance_items,
        "blogs": blogs,
    }


def _dump(model) -> Dict[str, Any]:
    return model.model_dump() if hasattr(model, "model_dump") else model.dict()


async def seed_database() -> Dict[str, int]:
    """Connects to MongoDB and updates portfolio collections with resume-synced data."""
    await connect_to_mongo()
    try:
        db = require_database()
        await db.command("ping")

        payload = build_resume_seed_payload()

        await db["about"].delete_many({})
        await db["about"].insert_one(_dump(payload["about"]))

        await db["experience"].delete_many({})
        if payload["experiences"]:
            await db["experience"].insert_many([_dump(exp) for exp in payload["experiences"]])

        await db["projects"].delete_many({})
        if payload["projects"]:
            await db["projects"].insert_many([_dump(proj) for proj in payload["projects"]])

        await db["websites"].delete_many({})
        if payload["freelance"]:
            await db["websites"].insert_many([_dump(item) for item in payload["freelance"]])

        await db["blogs"].delete_many({})
        if payload["blogs"]:
            await db["blogs"].insert_many([_dump(blog) for blog in payload["blogs"]])

        return {
            "about": 1,
            "experience": len(payload["experiences"]),
            "projects": len(payload["projects"]),
            "websites": len(payload["freelance"]),
            "blogs": len(payload["blogs"]),
        }
    finally:
        await close_mongo_connection()


if __name__ == "__main__":
    counts = asyncio.run(seed_database())
    print("Successfully seeded MongoDB collections:", counts)
