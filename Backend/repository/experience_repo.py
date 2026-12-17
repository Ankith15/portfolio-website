from db.database import require_database, serialize_doc, serialize_docs, to_object_id
from schemas.experiance_schema import ExperienceCreate, ExperienceUpdate
from typing import List, Optional, Dict, Any

COLLECTION_NAME = "experience"

async def get_all_experience() -> List[Dict[str, Any]]:
    db = require_database()
    cursor = db[COLLECTION_NAME].find().sort("order", 1)
    docs = await cursor.to_list(length=100)
    return serialize_docs(docs)

async def get_experience_by_id(item_id: str) -> Optional[Dict[str, Any]]:
    oid = to_object_id(item_id)
    if not oid:
        return None
    db = require_database()
    doc = await db[COLLECTION_NAME].find_one({"_id": oid})
    return serialize_doc(doc)

async def create_experience(item_in: ExperienceCreate) -> Dict[str, Any]:
    db = require_database()
    data = item_in.model_dump() if hasattr(item_in, "model_dump") else item_in.dict()
    # Serialize date fields if any
    if "start_date" in data and hasattr(data["start_date"], "isoformat"):
        data["start_date"] = data["start_date"].isoformat()
    if "end_date" in data and hasattr(data["end_date"], "isoformat"):
        data["end_date"] = data["end_date"].isoformat()

    result = await db[COLLECTION_NAME].insert_one(data)
    created_doc = await db[COLLECTION_NAME].find_one({"_id": result.inserted_id})
    return serialize_doc(created_doc)

async def update_experience(item_id: str, item_in: ExperienceUpdate) -> Optional[Dict[str, Any]]:
    oid = to_object_id(item_id)
    if not oid:
        return None
    db = require_database()
    data = item_in.model_dump(exclude_unset=True) if hasattr(item_in, "model_dump") else item_in.dict(exclude_unset=True)
    if not data:
        doc = await db[COLLECTION_NAME].find_one({"_id": oid})
        return serialize_doc(doc)

    if "start_date" in data and hasattr(data["start_date"], "isoformat"):
        data["start_date"] = data["start_date"].isoformat()
    if "end_date" in data and hasattr(data["end_date"], "isoformat"):
        data["end_date"] = data["end_date"].isoformat()

    await db[COLLECTION_NAME].update_one({"_id": oid}, {"$set": data})
    updated_doc = await db[COLLECTION_NAME].find_one({"_id": oid})
    return serialize_doc(updated_doc)

async def delete_experience(item_id: str) -> bool:
    oid = to_object_id(item_id)
    if not oid:
        return False
    db = require_database()
    result = await db[COLLECTION_NAME].delete_one({"_id": oid})
    return result.deleted_count > 0
