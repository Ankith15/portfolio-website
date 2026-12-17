from fastapi import APIRouter, HTTPException, status
from schemas.experiance_schema import ExperienceCreate, ExperienceUpdate, ExperienceResponse
from repository.experience_repo import (
    get_all_experience,
    get_experience_by_id,
    create_experience,
    update_experience,
    delete_experience
)
from typing import List

router = APIRouter(prefix="/experience", tags=["Experience & Career Tree"])

@router.get("", summary="Get all experience entries")
async def read_all_experience():
    return await get_all_experience()

@router.get("/{item_id}", response_model=ExperienceResponse, summary="Get single experience entry by ID")
async def read_experience_by_id(item_id: str):
    item = await get_experience_by_id(item_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experience entry with ID '{item_id}' not found"
        )
    return item

@router.post("", response_model=ExperienceResponse, status_code=status.HTTP_201_CREATED, summary="Create new experience entry")
async def insert_experience(item_in: ExperienceCreate):
    return await create_experience(item_in)

@router.put("/{item_id}", response_model=ExperienceResponse, summary="Update experience entry by ID")
async def edit_experience(item_id: str, item_in: ExperienceUpdate):
    item = await update_experience(item_id, item_in)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experience entry with ID '{item_id}' not found or invalid"
        )
    return item

@router.delete("/{item_id}", summary="Delete experience entry by ID")
async def remove_experience(item_id: str):
    success = await delete_experience(item_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Experience entry with ID '{item_id}' not found or invalid"
        )
    return {"message": "Experience entry deleted successfully", "id": item_id}
