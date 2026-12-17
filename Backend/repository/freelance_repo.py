from db.database import require_database, serialize_doc, serialize_docs, to_object_id
from schemas.freelance_schema import FreelanceCreate, FreelanceUpdate
from typing import List, Optional, Dict, Any

# Matches the "websites" collection created in MongoDB Atlas
COLLECTION_NAME = "websites"

async def get_all_freelance(only_active: bool = False) -> List[Dict[str, Any]]:
    db = require_database()
    query = {"status": True} if only_active else {}
    cursor = db[COLLECTION_NAME].find(query)
    docs = await cursor.to_list(length=100)
    return serialize_docs(docs)

async def get_freelance_by_id(item_id: str) -> Optional[Dict[str, Any]]:
    oid = to_object_id(item_id)
    if not oid:
        return None
    db = require_database()
    doc = await db[COLLECTION_NAME].find_one({"_id": oid})
    return serialize_doc(doc)

async def create_freelance(item_in: FreelanceCreate) -> Dict[str, Any]:
    db = require_database()
    data = item_in.model_dump() if hasattr(item_in, "model_dump") else item_in.dict()
    result = await db[COLLECTION_NAME].insert_one(data)
    created_doc = await db[COLLECTION_NAME].find_one({"_id": result.inserted_id})
    return serialize_doc(created_doc)

async def update_freelance(item_id: str, item_in: FreelanceUpdate) -> Optional[Dict[str, Any]]:
    oid = to_object_id(item_id)
    if not oid:
        return None
    db = require_database()
    data = item_in.model_dump(exclude_unset=True) if hasattr(item_in, "model_dump") else item_in.dict(exclude_unset=True)
    if not data:
        doc = await db[COLLECTION_NAME].find_one({"_id": oid})
        return serialize_doc(doc)

    await db[COLLECTION_NAME].update_one({"_id": oid}, {"$set": data})
    updated_doc = await db[COLLECTION_NAME].find_one({"_id": oid})
    return serialize_doc(updated_doc)

async def delete_freelance(item_id: str) -> bool:
    oid = to_object_id(item_id)
    if not oid:
        return False
    db = require_database()
    result = await db[COLLECTION_NAME].delete_one({"_id": oid})
    return result.deleted_count > 0
