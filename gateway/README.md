# LegaFetch Node.js Gateway

Production-facing TypeScript gateway for the LegaFetch AI API.

Responsibilities:

- request IDs and structured Fastify logs;
- fail-closed readiness checks;
- bounded upstream timeouts;
- graceful SIGTERM/SIGINT shutdown for rolling deployments;
- forwarding of API authentication without exposing the key to clients;
- a stable Node.js boundary in front of the Python retrieval/LLM core.

## Local development

```bash
npm ci
PYTHON_API_URL=http://localhost:8000 npm run dev
```

Copy `.env.example` to a local environment file when more configuration is
needed. Do not commit the copied file.

The gateway listens on `3001`. `/health` checks the gateway itself; `/ready`
checks the Python AI API. Requests under `/api/*` are forwarded upstream.

## Production proof points

Build with `npm run build`, run `npm test`, then deploy the image built from the
included Dockerfile. Configure `PYTHON_API_URL` and `UPSTREAM_TIMEOUT_MS`
through the runtime environment. API keys must be supplied by the caller and
are forwarded to the Python core for validation; the gateway never injects a
fallback credential.
