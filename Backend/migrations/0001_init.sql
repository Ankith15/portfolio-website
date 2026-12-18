-- Auto-generated from Ankith_R_Bhandary.docx via generate_d1_seed.py
DROP TABLE IF EXISTS about;
DROP TABLE IF EXISTS experience;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS websites;
DROP TABLE IF EXISTS blogs;

CREATE TABLE about (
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
);
CREATE TABLE experience (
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
);
CREATE TABLE projects (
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
);
CREATE TABLE websites (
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
);
CREATE TABLE blogs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  platform TEXT DEFAULT 'Medium',
  url TEXT NOT NULL,
  tools_json TEXT,
  summary TEXT,
  status INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS llm_logs (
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
);
CREATE INDEX IF NOT EXISTS idx_llm_logs_created_at ON llm_logs(created_at DESC);
CREATE TABLE IF NOT EXISTS chat_cache (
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
);
CREATE INDEX IF NOT EXISTS idx_chat_cache_expires ON chat_cache(expires_at);

INSERT INTO about (id, name, role, detail, short_detail, email, phone, github_url, linkedin_url, portfolio_url, permanent_address, current_address, permanent_address_link, current_address_link, skills_json, education_json) VALUES ('about-1', 'Ankith R Bhandary', 'AI Engineer', 'AI Engineer with 1.5+ years of production experience designing agentic AI systems, scalable FastAPI backend architectures, and enterprise data platforms for industrial asset and energy management. Specializes in autonomous Text-to-SQL copilots, multi-node LangGraph state machines, semantic caching with Redis Vector Search, and end-to-end database design with PostgreSQL. Delivers containerized microservices to Azure via CI/CD pipelines with strict multi-tenant RBAC enforcement.', 'I''m an AI Engineer at Zerogram with 1.5+ years of production experience designing agentic AI systems, scalable FastAPI backend architectures, and enterprise data platforms for industrial asset and energy management.', 'ankith15bhandary@gmail.com', '7619121233', 'https://github.com/Ankith15', 'http://www.linkedin.com/in/ankith-bhandary-642918240', 'https://ankith15.github.io/Portfolio_website/', 'Mangalore, Karnataka, India', 'Bangalore / Udupi, India', NULL, NULL, '{"Programming Languages": ["Python", "SQL", "R"], "Generative AI & Agents": ["LangGraph", "LangChain", "Multi-Agent Systems", "LLM APIs", "Hugging Face", "FAISS", "Pinecone"], "Machine Learning & Data": ["PyTorch", "TensorFlow", "Scikit-learn", "Pandas", "NumPy", "OpenCV", "XGBoost"], "Backend & Web Development": ["FastAPI", "Flask", "Streamlit", "SQLAlchemy", "Pydantic", "Redis (Caching)"], "Databases": ["PostgreSQL", "MongoDB Atlas", "MySQL"], "Cloud & DevOps": ["Azure (App Service, ACR, Pipelines CI/CD, Repos)", "Docker", "Cloudflare", "Git"], "Business Intelligence": ["Power BI", "Excel", "Tableau"]}', '[{"degree": "MSc Data Science", "institution": "Jain University", "location": "Bangalore, India", "period": "2022 – 2024"}, {"degree": "BSc (Economics, Statistics & Mathematics)", "institution": "St Aloysius College Mangalore", "location": "Mangalore, Karnataka", "period": "2019 – 2022"}]');
INSERT INTO experience (id, company_name, role, start_date, end_date, is_working, mode, sort_order, short_description, projects_json) VALUES ('exp-1', 'Bosch India Limited', 'Data Analyst Intern', 'Dec 2023', 'Feb 2024', 0, 'Onsite', 1, 'Performed EDA, preprocessing, and ML model development for a Feed Pump project achieving 98% accuracy, and built Power BI dashboards for Calibration VT Analysis and assembly-station pump production tracking.', '[{"name": "Feed Pump Fault Detection", "area": "Machine Learning and Predictive Analytics", "major_tools": ["Python", "Scikit-learn", "NumPy", "Pandas"], "all_tools": ["Python", "NumPy", "Pandas", "Seaborn", "Matplotlib", "Scikit-learn"], "short_description": "Built an ML model with 98% accuracy predicting final-stage Feed Pump outcomes.", "description": ["Utilized Python (NumPy, Pandas, Seaborn, Matplotlib) for exploratory data analysis (EDA).", "Built a machine learning model with 98% accuracy to predict final-stage outcomes, optimizing the production process."], "contributors": {}, "status": true, "link": null}, {"name": "Calibration VT Analysis Dashboard", "area": "Manufacturing Analytics & BI", "major_tools": ["Power BI", "Excel"], "all_tools": ["Power BI", "Excel", "Python"], "short_description": "Developed a Power BI dashboard to analyze and improve calibration efficiency in Fuel Injection Pump testing.", "description": ["Performed data preprocessing and developed a Power BI dashboard to analyze and improve calibration efficiency in Fuel Injection Pump testing."], "contributors": {}, "status": true, "link": null}, {"name": "Pump Production Tracking Dashboard", "area": "Manufacturing Analytics & BI", "major_tools": ["Power BI", "Excel"], "all_tools": ["Power BI", "Excel"], "short_description": "Power BI station tracking dashboard across 7–8 assembly stations using barcodes and rework status indicators.", "description": ["Tracked individual pump production across 7–8 assembly stations using serial numbers and barcodes with conditional status indicators."], "contributors": {}, "status": true, "link": null}]');
INSERT INTO experience (id, company_name, role, start_date, end_date, is_working, mode, sort_order, short_description, projects_json) VALUES ('exp-2', 'Prodigal AI', 'Agentic AI Intern', 'Feb 2025', 'Jun 2025', 0, 'Remote', 2, 'Developed LLM-powered Q&A and PDF RAG systems implementing Simple RAG, Advanced RAG reranking, and Cache RAG with source tracking and structured workflows.', '[{"name": "AI Question-Answering System", "area": "Generative AI & Retrieval QA", "major_tools": ["LLMs", "Python"], "all_tools": ["LLMs", "Python", "Retrieval QA", "Web Data Extraction"], "short_description": "Built an LLM-powered chatbot extracting structured website info to automate FAQ customer support.", "description": ["Developed an LLM-powered question answering system extracting and structuring company website content for instant customer responses."], "contributors": {}, "status": true, "link": null}, {"name": "PDF-Based RAG System", "area": "Retrieval-Augmented Generation", "major_tools": ["LLMs", "RAG", "Python"], "all_tools": ["LLMs", "Python", "Simple RAG", "Advanced RAG", "Cache RAG", "Source Tracking"], "short_description": "Implemented Simple RAG, Advanced RAG, and Cache RAG over PDFs with source tracking.", "description": ["Built a PDF-based RAG system using Simple RAG, Advanced RAG for ranking, and Cache RAG to accelerate repeated queries and reduce costs."], "contributors": {}, "status": true, "link": null}]');
INSERT INTO experience (id, company_name, role, start_date, end_date, is_working, mode, sort_order, short_description, projects_json) VALUES ('exp-3', 'Coresight Research', 'Data Executive', 'Jun 2025', 'Oct 2025', 0, 'Hybrid', 3, 'Built an automated CPG sales forecast evaluation system covering 85 CPG segments using Python and created Tableau executive dashboards.', '[{"name": "CPG Sales Forecast & Analytics System", "area": "Forecasting & BI", "major_tools": ["Python", "Tableau", "Forecasting"], "all_tools": ["Python", "Tableau", "Excel", "Statistical Forecasting", "YoY Analysis"], "short_description": "Compared model-predicted vs actual weekly sales across 85 CPG segments.", "description": ["Designed and implemented a CPG sales forecast system to compare model-predicted vs actual weekly sales covering 85 CPG segments using Python.", "Automated accuracy tracking, YoY growth analysis, and residual error computation, generating multi-level reports.", "Created Tableau dashboards to map trends, visualize key insights, and forecast future revenues."], "contributors": {}, "status": true, "link": null}]');
INSERT INTO experience (id, company_name, role, start_date, end_date, is_working, mode, sort_order, short_description, projects_json) VALUES ('exp-4', 'Zerogram', 'AI Engineer', 'Oct 2025', 'Present', 1, 'Onsite', 4, 'Designing agentic LangGraph AI assistants, PWA asset audit workflows, ML churn models, and scalable FastAPI + PostgreSQL + Redis microservices deployed to Azure.', '[{"name": "Agentic AI Assistant (LangGraph & Azure)", "area": "GenAI & Agentic AI", "major_tools": ["LangGraph", "FastAPI", "PostgreSQL", "Redis"], "all_tools": ["LangGraph", "FastAPI", "PostgreSQL", "Redis", "Docker", "Azure App Service", "Azure Pipelines"], "short_description": "Multi-tool LangGraph AI assistant for natural language enterprise DB querying, cutting reporting turnaround by 80%.", "description": ["Built an agentic multi-tool AI assistant using LangGraph to enable natural language querying across enterprise databases, cutting ad-hoc reporting turnaround by 80%.", "Engineered Redis semantic caching, tenant RBAC guardrails, and containerized deployment to Azure App Service via Azure Pipelines."], "contributors": {}, "status": true, "link": null}, {"name": "PWA for Asset Audit", "area": "Full-Stack & Multimodal AI", "major_tools": ["FastAPI", "PWA", "Image Feature Extraction", "Voice-to-Text"], "all_tools": ["FastAPI", "PWA", "Computer Vision", "Voice-to-Text", "PostgreSQL"], "short_description": "Led a team of 3 to build a PWA for asset audits with AI image feature extraction and voice-to-text.", "description": ["Led a team of 3 in designing and developing a Progressive Web Application (PWA) for asset audits.", "Worked on overall application architecture and backend design, and developed AI-based image feature extraction and voice-to-text features."], "contributors": {}, "status": true, "link": null}, {"name": "Customer Churn Prediction", "area": "Machine Learning", "major_tools": ["Python", "Scikit-learn", "XGBoost"], "all_tools": ["Python", "Scikit-learn", "XGBoost", "EDA", "Feature Engineering"], "short_description": "ML churn prediction model evaluated with Precision, Recall, F1-score, and ROC-AUC.", "description": ["Developed a machine learning model to predict customer churn using historical customer data, performing EDA, feature engineering, and model optimization.", "Evaluated model performance using Precision, Recall, F1-score, and ROC-AUC to support retention strategies."], "contributors": {}, "status": true, "link": null}, {"name": "Asset & Energy Management Backend", "area": "Backend Architecture", "major_tools": ["FastAPI", "PostgreSQL", "Redis", "Azure CI/CD"], "all_tools": ["FastAPI", "SQLAlchemy", "Alembic", "PostgreSQL", "Redis", "Docker", "Azure CI/CD", "RBAC"], "short_description": "Async REST microservices for 1,500+ assets and real-time smart meter feeds with Redis caching and RBAC.", "description": ["Developed asynchronous REST microservices for 1,500+ assets and real-time smart meter feeds, implementing Redis caching for sub-second query latency.", "Implemented PostgreSQL time-series data management, bulk ingestion pipelines, hierarchical multi-tenant RBAC, and automated Azure deployments using Docker and CI/CD."], "contributors": {}, "status": true, "link": null}]');
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-1', 'Agentic AI Assistant (LangGraph & Azure)', 'Agentic AI & LLMs', 'professional', 'Zerogram', '80% faster ad-hoc reporting', 1, '["LangGraph", "FastAPI", "Docker", "Azure App Service", "Azure Pipelines"]', '["LangGraph", "Python", "FastAPI", "Redis", "Text-to-SQL", "Docker", "Azure App Service", "Azure Pipelines"]', 'Built an agentic multi-tool AI assistant using LangGraph to enable natural language querying across enterprise databases, cutting ad-hoc reporting turnaround by 80%.', '["Built an agentic multi-tool AI assistant using LangGraph for natural language querying across enterprise databases.", "Cut ad-hoc reporting turnaround by 80% with Redis caching and multi-tenant guardrails.", "Containerized with Docker and deployed to Azure App Service via Azure Pipelines."]', '{}', 1, NULL, NULL);
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-2', 'Asset & Energy Management Backend', 'Backend Architecture', 'professional', 'Zerogram', '1,500+ assets • Sub-second latency', 2, '["FastAPI", "PostgreSQL", "Redis", "Docker", "Azure CI/CD"]', '["FastAPI", "SQLAlchemy", "PostgreSQL", "Redis", "Multi-Tenant RBAC", "Docker", "Azure CI/CD"]', 'Asynchronous REST microservices for 1,500+ assets and real-time smart meter feeds with Redis caching, PostgreSQL time-series data management, and hierarchical RBAC.', '["Developed asynchronous REST microservices for 1,500+ assets and real-time smart meter feeds.", "Implemented Redis caching for sub-second query latency and PostgreSQL time-series data management.", "Built bulk ingestion pipelines, hierarchical multi-tenant RBAC, and automated Azure CI/CD deployments."]', '{}', 1, NULL, NULL);
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-3', 'PWA for Asset Audit', 'Full-Stack & Multimodal AI', 'professional', 'Zerogram', 'Led team of 3', 3, '["FastAPI", "PWA", "Image Extraction", "Voice-to-Text"]', '["FastAPI", "PWA", "AI Image Feature Extraction", "Voice-to-Text", "PostgreSQL"]', 'Led a team of 3 to design and build a Progressive Web Application for asset audits with AI-based image feature extraction and voice-to-text capture.', '["Led a team of 3 in designing and developing a Progressive Web Application (PWA) for asset audits.", "Architected application and backend design with AI image feature extraction and voice-to-text workflows."]', '{}', 1, NULL, NULL);
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-4', 'Customer Churn Prediction', 'Machine Learning', 'professional', 'Zerogram', 'Precision, Recall, F1 & ROC-AUC', 4, '["Python", "Scikit-learn", "XGBoost", "EDA"]', '["Python", "Scikit-learn", "XGBoost", "Feature Engineering", "ROC-AUC"]', 'Developed customer churn prediction models with EDA, feature engineering, and model optimization evaluated on Precision, Recall, F1-score, and ROC-AUC.', '["Performed EDA, feature engineering, and model optimization for customer churn prediction using Scikit-learn and XGBoost.", "Evaluated models using Precision, Recall, F1-score, and ROC-AUC to support retention strategies."]', '{}', 1, NULL, NULL);
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-5', 'CPG Sales Forecast System', 'Predictive Analytics', 'professional', 'Coresight Research', '85 CPG segments covered', 5, '["Python", "Tableau", "Time-Series", "YoY Analysis"]', '["Python", "Tableau", "Excel", "Statistical Forecasting", "Residual Error Computation"]', 'Automated CPG sales forecast system comparing model-predicted vs actual weekly sales across 85 segments with accuracy tracking, YoY growth, and Tableau dashboards.', '["Designed and implemented a CPG sales forecast system covering 85 CPG segments using Python.", "Automated accuracy tracking, YoY growth analysis, and residual error computation with Tableau dashboards."]', '{}', 1, NULL, NULL);
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-6', 'Feed Pump ML & Calibration Analysis', 'Industrial ML & BI', 'professional', 'Bosch India Limited', '98% Model Accuracy', 6, '["Python", "NumPy", "Pandas", "Power BI", "Seaborn"]', '["Python", "NumPy", "Pandas", "Seaborn", "Matplotlib", "Power BI", "Excel"]', 'Built an ML model with 98% accuracy for Feed Pump final-stage outcomes and created Power BI dashboards for Calibration VT Analysis and assembly-station tracking.', '["Performed EDA with NumPy, Pandas, Seaborn, and Matplotlib and built a 98% accurate ML model.", "Developed Power BI dashboards for Calibration VT Analysis and multi-station pump production tracking."]', '{}', 1, NULL, NULL);
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-7', 'AI Powered Travel Agent (Using Agentic AI)', 'Agentic AI & LLMs', 'personal', NULL, 'Live Bus, Train, Flight & Hotel Agents', 1, '["LangChain", "Selenium", "Groq (Qwen-2.5-32B)", "Cohere API", "Streamlit"]', '["Python", "LangChain", "Multi-Agent Systems", "Streamlit", "Selenium", "Groq API", "Cohere API"]', 'AI-powered travel planner providing real-time bus, train, flight, and hotel details across India using modular LangChain agents, Selenium scraping, Groq, and Cohere.', '["Developed an AI-powered travel planner providing real-time information for buses, trains, flights, and hotels across India.", "Implemented LangChain-based modular agents for ticket search, hotel booking, and travel recommendations using live data.", "Built an interactive Streamlit interface with automated Selenium data collection and Groq + Cohere APIs."]', '{"Abhay Bisht": "https://github.com/AbhayBisht0801"}', 1, 'https://github.com/AbhayBisht0801/Travel-agent', 'https://github.com/AbhayBisht0801/Travel-agent');
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-8', 'Rice Blast Disease Detection System', 'Computer Vision & Deep Learning', 'personal', NULL, '95% Test Accuracy • DenseNet121 + MLflow', 2, '["TensorFlow", "Keras", "DenseNet121", "OpenCV", "Streamlit", "MLflow"]', '["Python", "TensorFlow", "Keras", "DenseNet121", "OpenCV", "ImageDataGenerator", "Streamlit", "MLflow"]', 'Rice plant disease classification using transfer learning with DenseNet121 in TensorFlow/Keras (95% test accuracy), OpenCV preprocessing, MLflow tracking, and Streamlit real-time inference.', '["Developed a rice plant disease classification system using transfer learning with DenseNet121 in TensorFlow and Keras achieving 95% accuracy.", "Applied image preprocessing and augmentation using OpenCV and ImageDataGenerator.", "Deployed via a Streamlit web application with MLflow experiment tracking."]', '{"Dhanush Bhandary": "https://github.com/dhanush01bhandary"}', 1, 'https://github.com/Ankith15/Rice_leaf_disease', 'https://github.com/Ankith15/Rice_leaf_disease');
INSERT INTO projects (id, name, area, category, company, metrics, sort_order, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link, github_link) VALUES ('proj-9', 'RAPTOR: Hierarchical RAG & Textbook Knowledge Mining', 'NLP & Advanced RAG', 'personal', NULL, 'GMM Clustering + BART Tree Index', 3, '["Hugging Face (BART)", "SentenceTransformers", "GMM", "Milvus Vector DB", "PyTorch"]', '["Python", "PyTorch", "Transformers", "BART", "SentenceTransformers", "Scikit-learn", "Milvus Vector DB", "NLTK"]', 'Implemented a RAPTOR hierarchical document indexing and retrieval pipeline clustering dense text embeddings via Gaussian Mixture Models and summarizing with BART for Milvus indexing.', '["Built an ingestion pipeline extracting PDF textbooks and encoding sentences with all-MiniLM-L6-v2.", "Applied Gaussian Mixture Models (GMM) to cluster embeddings and generated multi-level summaries with BART.", "Indexed hierarchical summaries into Milvus Vector DB for multi-abstraction semantic retrieval."]', '{}', 1, 'https://github.com/Ankith15/ML_NLP_projects/tree/main/Textbook_Mining', 'https://github.com/Ankith15/ML_NLP_projects/tree/main/Textbook_Mining');
INSERT INTO websites (id, company_name, area, project_status, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link) VALUES ('free-1', 'kalpanatourist.com', 'backend', 'Live', '["FastAPI", "MongoDB Atlas", "Cloudinary", "Cloudflare", "Python"]', '["FastAPI", "Python", "MongoDB Atlas", "Motor", "Cloudinary", "Cloudflare", "JWT", "Pytest"]', 'Production-grade asynchronous travel and tourism backend using FastAPI, MongoDB Atlas, Cloudinary media pipeline, JWT auth, and Cloudflare edge caching.', '["Engineered an asynchronous RESTful backend for Kalpana Tourist covering tour packages, hotels, and bookings.", "Integrated Cloudinary media uploads, JWT admin auth, and Cloudflare SSL/TLS & caching for kalpanatourist.com."]', '{}', 1, 'https://kalpanatourist.com');
INSERT INTO websites (id, company_name, area, project_status, major_tools_json, all_tools_json, short_description, description_json, contributors_json, status, link) VALUES ('free-2', 'Client Project (Under Development)', 'backend', 'In Development', '["FastAPI", "Celery", "Redis", "PostgreSQL"]', '["FastAPI", "Celery", "Redis", "PostgreSQL"]', 'Asynchronous client backend system under active development.', '["Building asynchronous task-queue and REST backend services with FastAPI, Celery, Redis, and PostgreSQL."]', '{}', 1, 'https://kalpanatourist.com');
INSERT INTO blogs (id, title, platform, url, tools_json, summary, status, sort_order) VALUES ('blog-1', 'Breaking Down ‘Attention Is All You Need’: A Deep Dive into Transformers', 'Medium', 'https://medium.com/@ankith15bhandary/breaking-down-attention-is-all-you-need-a-deep-dive-into-transformers-148b58cdc067?sharedUserId=ankith15bhandary', '["PyTorch", "Transformers", "Deep Learning"]', 'Deep dive into the Transformer architecture and self-attention mechanism.', 1, 1);
INSERT INTO blogs (id, title, platform, url, tools_json, summary, status, sort_order) VALUES ('blog-2', 'Unlocking the Power of RAG: Simple, Advanced, and Cache RAG', 'Medium', 'https://medium.com/@ankith15bhandary/unlocking-the-power-of-rag-simple-advanced-and-cache-rag-c883ba5b0f87?sharedUserId=ankith15bhandary', '["Python", "LangChain", "Vector DBs", "RAG"]', 'Practical exploration of Simple RAG, Advanced RAG reranking, and semantic Cache RAG patterns.', 1, 2);
