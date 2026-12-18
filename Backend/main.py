import os
import sys
from contextlib import asynccontextmanager

# Ensure backend directory is in Python path for absolute imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from core.config import settings
from db.database import (
    DatabaseUnavailableError,
    connect_to_mongo,
    close_mongo_connection,
    db_instance,
    get_database,
)

# Routers
from api.about import router as about_router
from api.experience import router as experience_router
from api.freelance import router as freelance_router
from api.projects import router as projects_router
from api.blogs import router as blogs_router
from api.chat import eval_router as llm_eval_router
from api.chat import router as chat_router
from api.personnel_details import router as legacy_personnel_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Connect to MongoDB Atlas
    await connect_to_mongo()
    yield
    # Shutdown: Close MongoDB connection
    await close_mongo_connection()


app = FastAPI(
    title="Portfolio Backend API",
    description="FastAPI + MongoDB Atlas backend providing full CRUD for About Details, Career Experience, Freelance Websites, Portfolio Projects, and Technical Blogs.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration (allowing React frontend to connect)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handlers for unavailable MongoDB connection
@app.exception_handler(DatabaseUnavailableError)
@app.exception_handler(PyMongoError)
async def database_unavailable_handler(_request: Request, exc: Exception):
    return JSONResponse(
        status_code=503,
        content={
            "detail": f"MongoDB is currently unavailable: {exc}",
            "database": "disconnected",
        },
    )


# Register API Routers
app.include_router(about_router, prefix="/api")
app.include_router(experience_router, prefix="/api")
app.include_router(freelance_router, prefix="/api")
app.include_router(projects_router, prefix="/api")
app.include_router(blogs_router, prefix="/api")
app.include_router(chat_router, prefix="/api")
app.include_router(llm_eval_router, prefix="/api")
app.include_router(legacy_personnel_router, prefix="/api")


@app.get("/", tags=["Health"])
async def root():
    return {
        "message": "Welcome to Ankith's Portfolio Backend API!",
        "status": "healthy",
        "documentation": "/docs",
        "version": "1.0.0"
    }


@app.get("/api/health", tags=["Health"])
async def health_check(db=Depends(get_database)):
    try:
        if db is not None:
            await db.command("ping")
            db_status = "connected"
            db_name = db.name
        else:
            db_status = f"disconnected ({db_instance.connection_error})" if db_instance.connection_error else "disconnected"
            db_name = None
    except Exception as e:
        db_status = f"error: {str(e)}"
        db_name = None

    return {
        "status": "healthy",
        "database": db_status,
        "database_name": db_name,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)