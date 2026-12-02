from __future__ import annotations

import os
from functools import lru_cache

from langchain_core.documents import Document

from .workflow import build_graph


class DemoRetriever:
    """Safe local fallback used by tests and local smoke runs."""

    def __init__(self) -> None:
        self.docs = [
            Document(
                page_content="İş sözleşmesinin feshi halinde ihbar süresi kıdeme göre belirlenir.",
                metadata={"source": "4857 sayılı İş Kanunu, m.17", "authority_score": 98},
            ),
            Document(
                page_content="Deneme süreli iş sözleşmesinde deneme süresi en çok iki ay olabilir.",
                metadata={"source": "4857 sayılı İş Kanunu, m.15", "authority_score": 98},
            ),
        ]

    def invoke(self, query: str):
        terms = set(query.lower().split())
        scored = sorted(
            self.docs,
            key=lambda doc: len(terms & set(doc.page_content.lower().split())),
            reverse=True,
        )
        return scored if scored and terms & set(scored[0].page_content.lower().split()) else []


@lru_cache(maxsize=1)
def get_graph():
    """Create the production graph lazily so Lambda can reuse it across warms."""
    if os.getenv("RAG_DEMO", "0") == "1":
        return build_graph(DemoRetriever())

    from langchain_aws import ChatBedrockConverse
    from langchain_huggingface import HuggingFaceEmbeddings
    from langchain_qdrant import QdrantVectorStore
    from qdrant_client import QdrantClient

    qdrant_url = os.environ["QDRANT_URL"]
    client = QdrantClient(url=qdrant_url, api_key=os.getenv("QDRANT_API_KEY"))
    embeddings = HuggingFaceEmbeddings(
        model_name=os.getenv("EMBEDDING_MODEL", "intfloat/multilingual-e5-small")
    )
    store = QdrantVectorStore(
        client=client,
        collection_name=os.getenv("QDRANT_COLLECTION", "lexordo_pasajlar"),
        embedding=embeddings,
    )
    retriever = store.as_retriever(search_kwargs={"k": int(os.getenv("RETRIEVER_K", "5"))})
    model = ChatBedrockConverse(
        model=os.getenv("BEDROCK_MODEL_ID", "anthropic.claude-3-5-sonnet-20241022-v2:0"),
        region_name=os.getenv("AWS_REGION", "eu-central-1"),
        temperature=0.1,
        max_tokens=700,
    )
    return build_graph(retriever, model)
