# LegaFetch LangGraph RAG

Production-oriented reference service for LegaFetch: a source-grounded legal
research workflow built with LangChain, LangGraph, Qdrant and Amazon Bedrock
Claude. It is intentionally isolated from the existing API so it can be
deployed and evaluated independently.

## What is real here?

- LangChain `QdrantVectorStore` performs retrieval.
- LangGraph owns a compiled state graph: retrieve → prepare context → answer
  or abstain.
- Bedrock Claude is the generation model in production configuration.
- Every answer returns source citations and an execution trace.
- The no-evidence branch refuses to invent an answer.
- `template.yaml` deploys the FastAPI handler through a Lambda container image +
  API Gateway. The image form is intentional: the existing Qdrant collection is
  embedded with multilingual-e5-small, and shipping that compatible embedding
  runtime is not realistic as a tiny ZIP function.

## Local smoke test

```bash
cd legafetch-api/langgraph-rag
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
set -a; source .env; set +a
uvicorn app.main:app --reload --port 8010
curl -X POST http://localhost:8010/v1/rag/query \
  -H 'content-type: application/json' \
  -H 'x-api-key: local-dev-key' \
  -d '{"query":"ihbar süresi nedir?"}'
```

Set `RAG_DEMO=0`, provide Qdrant credentials, AWS credentials and Bedrock
model access to run the production path. The Bedrock model ID is configurable
because availability depends on AWS region and account model access.

## Test

```bash
pytest -q
```

## Deploy shape

```bash
sam build
sam deploy --guided
```

The template grants only Bedrock invocation to the Lambda role. Qdrant and API
keys are resolved from deployment-time parameter/secret paths rather than
committed to the repository. Before a real deployment, replace the placeholder
secret paths with the account's chosen SSM/Secrets Manager setup and add a
custom domain, throttling, and structured log retention.

## CV-safe wording after deployment

> Built and deployed a source-grounded legal RAG API using LangChain,
> LangGraph, Qdrant, Amazon Bedrock Claude, AWS Lambda and API Gateway;
> implemented citation-bearing responses, abstention on missing evidence, and
> a testable state-graph workflow.
