from fastapi import APIRouter, HTTPException, Query
from schemas.chat_schema import (
    ChatRequest,
    ChatResponse,
    FeedbackUpdateRequest,
    LlmEvalResponse,
    LogActionResponse,
    ResolveLogRequest,
)
from services.chat_service import (
    generate_chat_reply,
    get_llm_eval_data,
    resolve_llm_log,
    update_llm_feedback,
)

router = APIRouter(prefix="/chat", tags=["AI Portfolio Chatbot"])
eval_router = APIRouter(tags=["LLM Evaluation"])


@router.post("", response_model=ChatResponse, summary="Ask Ankith's MongoDB-grounded AI assistant")
async def chat_with_portfolio(request: ChatRequest):
    return await generate_chat_reply(request.message, request.history)


@eval_router.get("/llm-eval", response_model=LlmEvalResponse, summary="Get LLM evaluation summary and query telemetry logs")
@eval_router.get("/llm-logs", response_model=LlmEvalResponse, summary="Alias for LLM telemetry logs")
async def read_llm_eval_logs(limit: int = Query(25, ge=1, le=100)):
    return await get_llm_eval_data(limit=limit)


@eval_router.post("/llm-logs/{log_id}/feedback", response_model=LogActionResponse, summary="Submit thumbs up/down feedback on an assistant reply")
@eval_router.patch("/llm-logs/{log_id}/feedback", response_model=LogActionResponse, summary="Update thumbs up/down feedback on an assistant reply")
async def submit_feedback(log_id: str, payload: FeedbackUpdateRequest):
    try:
        return await update_llm_feedback(log_id, payload.feedback)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@eval_router.post("/llm-logs/{log_id}/resolve", response_model=LogActionResponse, summary="Mark a flagged LLM query as considered/resolved for development")
@eval_router.patch("/llm-logs/{log_id}/resolve", response_model=LogActionResponse, summary="Update resolution status without changing stored feedback")
async def resolve_log_entry(log_id: str, payload: ResolveLogRequest):
    try:
        return await resolve_llm_log(log_id, payload.resolution_status)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
