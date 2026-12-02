from typing import Any, TypedDict

from pydantic import BaseModel, Field


class QueryRequest(BaseModel):
    query: str = Field(min_length=3, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=10)


class Citation(BaseModel):
    id: str
    source: str
    text: str
    score: float | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class QueryResponse(BaseModel):
    answer: str
    citations: list[Citation]
    abstained: bool
    trace: list[str]


class RAGState(TypedDict, total=False):
    query: str
    top_k: int
    documents: list[Any]
    context: str
    answer: str
    citations: list[Citation]
    abstained: bool
    trace: list[str]
