from fastapi import APIRouter
from schemas.chat_schema import ChatRequest, ChatResponse
from services.chat_service import generate_chat_reply

router = APIRouter(prefix="/chat", tags=["AI Portfolio Chatbot"])


@router.post("", response_model=ChatResponse, summary="Ask Ankith's MongoDB-grounded AI assistant")
async def chat_with_portfolio(request: ChatRequest):
    return await generate_chat_reply(request.message, request.history)
