from fastapi import APIRouter, HTTPException, Query, status
from schemas.blog_schema import BlogCreate, BlogUpdate, BlogResponse
from repository.blog_repo import (
    get_all_blogs,
    get_blog_by_id,
    create_blog,
    update_blog,
    delete_blog
)
from typing import List

router = APIRouter(prefix="/blogs", tags=["Technical Blogs"])

@router.get("", response_model=List[BlogResponse], summary="Get all technical blogs")
async def read_all_blogs(only_active: bool = Query(False, description="Filter only active blogs")):
    return await get_all_blogs(only_active=only_active)

@router.get("/{item_id}", response_model=BlogResponse, summary="Get single blog by ID")
async def read_blog_by_id(item_id: str):
    item = await get_blog_by_id(item_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Blog with ID '{item_id}' not found"
        )
    return item

@router.post("", response_model=BlogResponse, status_code=status.HTTP_201_CREATED, summary="Create new blog entry")
async def insert_blog(item_in: BlogCreate):
    return await create_blog(item_in)

@router.put("/{item_id}", response_model=BlogResponse, summary="Update blog entry by ID")
async def edit_blog(item_id: str, item_in: BlogUpdate):
    item = await update_blog(item_id, item_in)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Blog with ID '{item_id}' not found or invalid"
        )
    return item

@router.delete("/{item_id}", summary="Delete blog entry by ID")
async def remove_blog(item_id: str):
    success = await delete_blog(item_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Blog with ID '{item_id}' not found or invalid"
        )
    return {"message": "Blog entry deleted successfully", "id": item_id}
