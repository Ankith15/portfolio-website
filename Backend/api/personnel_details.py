from fastapi import APIRouter, HTTPException, status
from schemas.about_schema import About, AboutItemCreate, AboutItemResponse
from repository.about_repo import get_all_about, create_about
from typing import List

router = APIRouter(prefix="/portfolio/about", tags=["Portfolio Websites Personnel Details"])

@router.get("/get-data", response_model=List[AboutItemResponse], summary="Get about details")
async def get_about_details():
    return await get_all_about()

@router.post("/insert", response_model=AboutItemResponse, status_code=status.HTTP_201_CREATED, summary="Insert about details")
async def insert_about_data(item_in: AboutItemCreate):
    return await create_about(item_in)