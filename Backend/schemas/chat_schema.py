from pydantic import BaseModel, Field
from typing import List, Literal


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User question for the portfolio AI assistant")
    history: List[ChatHistoryItem] = Field(default_factory=list, description="Recent conversation history")


class ChatResponse(BaseModel):
    reply: str = Field(..., description="Assistant response grounded in MongoDB portfolio data")
    data_source: str = Field("mongodb", description="Source of portfolio knowledge")
    mode: str = Field(..., description="Response engine used (llm provider or grounded_retrieval)")
    timestamp: str = Field(..., description="Formatted response timestamp")
