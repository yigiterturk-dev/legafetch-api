import hmac
import os

from fastapi import FastAPI, Header, HTTPException

from .models import QueryRequest, QueryResponse
from .service import get_graph
from .workflow import run_query

app = FastAPI(title="LegaFetch LangGraph RAG API", version="1.0.0")


def check_api_key(value: str | None) -> None:
    expected = os.getenv("RAG_API_KEY", "")
    if expected and not hmac.compare_digest(value or "", expected):
        raise HTTPException(status_code=401, detail="Invalid API key")


@app.get("/health")
def health():
    return {"status": "ok", "service": "langgraph-rag"}


@app.post("/v1/rag/query", response_model=QueryResponse)
def query(request: QueryRequest, x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return run_query(get_graph(), request.query, request.top_k)


try:
    from mangum import Mangum

    handler = Mangum(app)
except ImportError:  # local tests do not need the Lambda adapter
    handler = None
