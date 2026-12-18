from pydantic import BaseModel, Field
from typing import Any, Dict, List, Literal, Optional


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User question for the portfolio AI assistant")
    history: List[ChatHistoryItem] = Field(default_factory=list, description="Recent conversation history")


class ChatResponse(BaseModel):
    reply: str = Field(..., description="Assistant response grounded in portfolio data")
    log_id: Optional[str] = Field(None, description="Unique telemetry log ID in DB")
    feedback: Optional[Literal["up", "down"]] = Field(None, description="Visitor feedback on this response")
    resolution_status: Optional[str] = Field("open", description="Developer resolution state")
    data_source: str = Field("mongodb", description="Source of portfolio knowledge")
    mode: str = Field(..., description="Response engine used (provider or grounded_retrieval)")
    provider: Optional[str] = Field(None, description="Provider name (cohere, workers_ai, grounded_retrieval)")
    model: Optional[str] = Field(None, description="Model identifier used")
    status: Optional[str] = Field(None, description="Routing status (primary, backup_llm, backup_retrieval)")
    latency_ms: int = Field(0, description="LLM or cache latency in milliseconds")
    total_latency_ms: int = Field(0, description="Total endpoint latency in milliseconds")
    input_tokens: int = Field(0, description="Input/prompt tokens used")
    output_tokens: int = Field(0, description="Output/completion tokens used")
    total_tokens: int = Field(0, description="Total tokens used")
    cache_hit: bool = Field(False, description="Whether response was served from query cache")
    tokens_saved: int = Field(0, description="Tokens saved when served from cache")
    timestamp: str = Field(..., description="Formatted response timestamp")


class LlmLogEntry(BaseModel):
    id: str
    query: str
    reply_preview: Optional[str] = None
    provider: str
    model: str
    status: str
    latency_ms: int = 0
    total_latency_ms: int = 0
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    tokens_saved: int = 0
    cache_key: Optional[str] = None
    data_source: str = "mongodb"
    fallback_reason: Optional[str] = None
    feedback: Optional[Literal["up", "down"]] = None
    feedback_at: Optional[str] = None
    resolution_status: Optional[str] = "open"
    resolved_at: Optional[str] = None
    created_at: str


class FeedbackUpdateRequest(BaseModel):
    feedback: Optional[Literal["up", "down"]] = None


class ResolveLogRequest(BaseModel):
    resolution_status: Literal["resolved", "open"] = "resolved"


class LogActionResponse(BaseModel):
    ok: bool = True
    id: str
    feedback: Optional[Literal["up", "down"]] = None
    feedback_at: Optional[str] = None
    resolution_status: str = "open"
    resolved_at: Optional[str] = None


class LlmEvalResponse(BaseModel):
    summary: Dict[str, Any]
    logs: List[LlmLogEntry]
