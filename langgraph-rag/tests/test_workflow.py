from langchain_core.documents import Document

from app.workflow import build_graph, run_query


class FakeRetriever:
    def __init__(self, docs):
        self.docs = docs

    def invoke(self, query):
        return self.docs


def test_graph_returns_citations_and_trace():
    graph = build_graph(
        FakeRetriever([Document(page_content="Kaynak metni", metadata={"source": "Kanun m.1"})])
    )
    result = run_query(graph, "soru")
    assert result["abstained"] is False
    assert result["citations"][0]["source"] == "Kanun m.1"
    assert result["trace"] == ["retrieved:1", "context:prepared", "answer:grounded"]


def test_graph_abstains_without_evidence():
    result = run_query(build_graph(FakeRetriever([])), "soru")
    assert result["abstained"] is True
    assert result["citations"] == []
    assert "abstain:no-evidence" in result["trace"]
