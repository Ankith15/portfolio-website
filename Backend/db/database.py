from motor.motor_asyncio import AsyncIOMotorClient
from core.config import settings
from bson import ObjectId
import certifi
import logging
from typing import Optional, List, Dict, Any

logger = logging.getLogger(__name__)

class DatabaseUnavailableError(Exception):
    """Raised when a MongoDB operation is attempted without an active connection."""


class Database:
    client: AsyncIOMotorClient = None
    db = None
    connection_error: Optional[str] = None

db_instance = Database()

async def connect_to_mongo():
    try:
        db_instance.connection_error = None
        client = AsyncIOMotorClient(
            settings.MONGODB_URI,
            tlsCAFile=certifi.where(),
            serverSelectionTimeoutMS=5000,
        )
        # Force topology/SRV DNS verification on startup instead of lazily on the first query
        await client.admin.command("ping")
        db_name = (settings.DATABASE_NAME).strip().lower()
        db_instance.client = client
        db_instance.db = client[db_name]
        logger.info(f"Connected to MongoDB: {db_name}")
    except Exception as e:
        db_instance.client = None
        db_instance.db = None
        db_instance.connection_error = str(e)
        logger.error(f"Could not connect to MongoDB: {e}")

async def close_mongo_connection():
    if db_instance.client:
        db_instance.client.close()
        logger.info("Closed MongoDB connection.")

def get_database():
    return db_instance.db

def require_database():
    """Returns active database handle or raises DatabaseUnavailableError."""
    if db_instance.db is None:
        raise DatabaseUnavailableError(
            db_instance.connection_error or "MongoDB connection is not initialized."
        )
    return db_instance.db

def serialize_doc(doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """Converts MongoDB BSON _id to string id for Pydantic serialization."""
    if not doc:
        return None
    data = dict(doc)
    if "_id" in data:
        data["id"] = str(data.pop("_id"))
    return data

def serialize_docs(docs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Serializes a list of MongoDB documents."""
    return [serialize_doc(doc) for doc in docs if doc]

def to_object_id(id_str: str) -> Optional[ObjectId]:
    """Safely converts string to ObjectId, returns None if invalid."""
    try:
        return ObjectId(id_str)
    except Exception:
        return None