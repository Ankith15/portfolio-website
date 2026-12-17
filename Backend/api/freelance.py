from fastapi import APIRouter, HTTPException, Query, status
from schemas.freelance_schema import FreelanceCreate, FreelanceUpdate, FreelanceResponse
from repository.freelance_repo import (
    get_all_freelance,
    get_freelance_by_id,
    create_freelance,
    update_freelance,
    delete_freelance
)
from typing import List

router = APIRouter(prefix="/freelance", tags=["Freelance Websites"])

@router.get("", response_model=List[FreelanceResponse], summary="Get all freelance client websites")
async def read_all_freelance(only_active: bool = Query(False, description="Filter only active/visible websites")):
    return await get_all_freelance(only_active=only_active)

@router.get("/{item_id}", response_model=FreelanceResponse, summary="Get single freelance website by ID")
async def read_freelance_by_id(item_id: str):
    item = await get_freelance_by_id(item_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Freelance website with ID '{item_id}' not found"
        )
    return item

@router.post("", response_model=FreelanceResponse, status_code=status.HTTP_201_CREATED, summary="Create new freelance website entry")
async def insert_freelance(item_in: FreelanceCreate):
    return await create_freelance(item_in)

@router.put("/{item_id}", response_model=FreelanceResponse, summary="Update freelance website by ID")
async def edit_freelance(item_id: str, item_in: FreelanceUpdate):
    item = await update_freelance(item_id, item_in)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Freelance website with ID '{item_id}' not found or invalid"
        )
    return item

@router.delete("/{item_id}", summary="Delete freelance website by ID")
async def remove_freelance(item_id: str):
    success = await delete_freelance(item_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Freelance website with ID '{item_id}' not found or invalid"
        )
    return {"message": "Freelance website deleted successfully", "id": item_id}
