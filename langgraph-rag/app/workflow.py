"""A small, inspectable LangGraph RAG workflow.

The graph deliberately keeps retrieval, grounding, and answer generation as
separate nodes. That makes the service easy to test without an LLM and gives
us a useful trace in production rather than a black-box chain.
"""

from __future__ import annotations

from typing import Any, Callable

from langchain_core.documents import Document
from langchain_core.prompts import ChatPromptTemplate
from langgraph.graph import END, START, StateGraph

from .models import Citation, RAGState


SYSTEM_PROMPT = """Sen Türk hukuk araştırma asistanısın.
Yalnızca verilen kaynak pasajlarına dayan. Kaynaklarda olmayan bir bilgiyi
uydurma. Yeterli kanıt yoksa bunu açıkça söyle. Cevabın sonunda kullandığın
kaynakları [S1], [S2] biçiminde belirt. Bu çıktı hukuki danışmanlık değildir.
"""

PROMPT = ChatPromptTemplate.from_messages(
    [("system", SYSTEM_PROMPT), ("human", "Soru: {query}\n\nKaynaklar:\n{context}")]
)


def _source_id(index: int, doc: Document) -> str:
    return str(doc.metadata.get("docId") or doc.metadata.get("source") or f"S{index}")


def _citation(index: int, doc: Document) -> Citation:
    metadata = dict(doc.metadata)
    raw_score = metadata.get("score")
    score = float(raw_score) if isinstance(raw_score, (int, float)) else None
    return Citation(
        id=f"S{index}",
        source=str(metadata.get("source") or metadata.get("kaynak") or "Bilinmeyen kaynak"),
        text=(doc.page_content or "")[:4000],
        score=score,
        metadata=metadata,
    )


def build_graph(retriever: Any, model: Any | None = None):
    """Build a compiled graph from a retriever and optional chat model.

    ``retriever`` only needs an ``invoke(query)`` method, so tests can use a
    tiny in-memory fake and production can use LangChain's Qdrant retriever.
    """

    def retrieve(state: RAGState) -> RAGState:
        docs = list(retriever.invoke(state["query"]))[: state["top_k"]]
        trace = [*state.get("trace", []), f"retrieved:{len(docs)}"]
        return {"documents": docs, "trace": trace}

    def prepare_context(state: RAGState) -> RAGState:
        docs = state.get("documents", [])
        citations = [_citation(i, doc) for i, doc in enumerate(docs, start=1)]
        context = "\n\n".join(
            f"[{citation.id}] {citation.source}\n{citation.text}"
            for citation in citations
        )
        trace = [*state.get("trace", []), "context:prepared"]
        return {"context": context, "citations": citations, "trace": trace}

    def decide(state: RAGState) -> str:
        return "answer" if state.get("documents") else "abstain"

    def abstain(state: RAGState) -> RAGState:
        return {
            "answer": "Bu soru için güvenilir bir kaynak pasajı bulunamadı.",
            "abstained": True,
            "trace": [*state.get("trace", []), "abstain:no-evidence"],
        }

    def answer(state: RAGState) -> RAGState:
        if model is None:
            # Local/dev mode remains useful without a cloud credential, while
            # making it impossible to confuse extraction with generation.
            text = "\n\n".join(
                f"[{c.id}] {c.text}" for c in state.get("citations", [])
            )
            answer_text = f"Kaynak pasajları:\n{text}\n\nNot: Bedrock modeli bağlı değil; bu çıktı özetlenmemiş kaynak görünümüdür."
        else:
            messages = PROMPT.format_messages(
                query=state["query"], context=state.get("context", "")
            )
            response = model.invoke(messages)
            answer_text = str(getattr(response, "content", response)).strip()
        return {
            "answer": answer_text,
            "abstained": False,
            "trace": [*state.get("trace", []), "answer:grounded"],
        }

    graph = StateGraph(RAGState)
    graph.add_node("retrieve", retrieve)
    graph.add_node("prepare_context", prepare_context)
    graph.add_node("abstain", abstain)
    graph.add_node("answer", answer)
    graph.add_edge(START, "retrieve")
    graph.add_edge("retrieve", "prepare_context")
    graph.add_conditional_edges("prepare_context", decide, {"answer": "answer", "abstain": "abstain"})
    graph.add_edge("answer", END)
    graph.add_edge("abstain", END)
    return graph.compile()


def run_query(graph: Any, query: str, top_k: int = 5) -> dict[str, Any]:
    state = graph.invoke({"query": query, "top_k": top_k, "trace": []})
    return {
        "answer": state["answer"],
        "citations": [citation.model_dump() for citation in state.get("citations", [])],
        "abstained": state.get("abstained", False),
        "trace": state.get("trace", []),
    }
