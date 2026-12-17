from fastapi import APIRouter, HTTPException, status
from schemas.about_schema import AboutItemCreate, AboutItemUpdate, AboutItemResponse
from repository.about_repo import (
    get_all_about,
    get_about_by_id,
    create_about,
    update_about,
    delete_about
)
from typing import List

router = APIRouter(prefix="/about", tags=["About & Personal Details"])

@router.get("", response_model=List[AboutItemResponse], summary="Get all about entries")
async def read_all_about():
    return await get_all_about()

@router.get("/{item_id}", response_model=AboutItemResponse, summary="Get single about entry by ID")
async def read_about_by_id(item_id: str):
    item = await get_about_by_id(item_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"About entry with ID '{item_id}' not found"
        )
    return item

@router.post("", response_model=AboutItemResponse, status_code=status.HTTP_201_CREATED, summary="Create new about entry")
async def insert_about(item_in: AboutItemCreate):
    return await create_about(item_in)

@router.put("/{item_id}", response_model=AboutItemResponse, summary="Update about entry by ID")
async def edit_about(item_id: str, item_in: AboutItemUpdate):
    item = await update_about(item_id, item_in)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"About entry with ID '{item_id}' not found or invalid"
        )
    return item

@router.delete("/{item_id}", summary="Delete about entry by ID")
async def remove_about(item_id: str):
    success = await delete_about(item_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"About entry with ID '{item_id}' not found or invalid"
        )
    return {"message": "About entry deleted successfully", "id": item_id}
