from db.database import require_database, serialize_doc, serialize_docs, to_object_id
from schemas.about_schema import AboutItemCreate, AboutItemUpdate
from typing import List, Optional, Dict, Any

COLLECTION_NAME = "about"

async def get_all_about() -> List[Dict[str, Any]]:
    db = require_database()
    cursor = db[COLLECTION_NAME].find()
    docs = await cursor.to_list(length=100)
    return serialize_docs(docs)

async def get_about_by_id(item_id: str) -> Optional[Dict[str, Any]]:
    oid = to_object_id(item_id)
    if not oid:
        return None
    db = require_database()
    doc = await db[COLLECTION_NAME].find_one({"_id": oid})
    return serialize_doc(doc)

async def create_about(item_in: AboutItemCreate) -> Dict[str, Any]:
    db = require_database()
    data = item_in.model_dump() if hasattr(item_in, "model_dump") else item_in.dict()
    result = await db[COLLECTION_NAME].insert_one(data)
    created_doc = await db[COLLECTION_NAME].find_one({"_id": result.inserted_id})
    return serialize_doc(created_doc)

async def update_about(item_id: str, item_in: AboutItemUpdate) -> Optional[Dict[str, Any]]:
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

async def delete_about(item_id: str) -> bool:
    oid = to_object_id(item_id)
    if not oid:
        return False
    db = require_database()
    result = await db[COLLECTION_NAME].delete_one({"_id": oid})
    return result.deleted_count > 0
