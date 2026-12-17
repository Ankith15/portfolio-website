from fastapi import APIRouter, HTTPException, Query, status
from schemas.personnel_projects import ProjectCreate, ProjectUpdate, ProjectResponse
from repository.projects_repo import (
    get_all_projects,
    get_project_by_id,
    create_project,
    update_project,
    delete_project
)
from typing import List, Optional

router = APIRouter(prefix="/projects", tags=["Portfolio Projects"])

@router.get("", response_model=List[ProjectResponse], summary="Get all projects (personal & professional)")
async def read_all_projects(
    category: Optional[str] = Query(None, description="Filter by category ('personal' or 'professional')"),
    only_active: bool = Query(False, description="Filter only active projects")
):
    return await get_all_projects(category=category, only_active=only_active)

@router.get("/{item_id}", response_model=ProjectResponse, summary="Get single project by ID")
async def read_project_by_id(item_id: str):
    item = await get_project_by_id(item_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{item_id}' not found"
        )
    return item

@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED, summary="Create new project")
async def insert_project(item_in: ProjectCreate):
    return await create_project(item_in)

@router.put("/{item_id}", response_model=ProjectResponse, summary="Update project by ID")
async def edit_project(item_id: str, item_in: ProjectUpdate):
    item = await update_project(item_id, item_in)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{item_id}' not found or invalid"
        )
    return item

@router.delete("/{item_id}", summary="Delete project by ID")
async def remove_project(item_id: str):
    success = await delete_project(item_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with ID '{item_id}' not found or invalid"
        )
    return {"message": "Project deleted successfully", "id": item_id}
