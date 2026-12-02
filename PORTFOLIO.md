# LegaFetch — portfolio evidence draft

LegaFetch is a legal-information retrieval product that combines a Python AI
core with a production-oriented Node.js/TypeScript gateway for authenticated,
observable API delivery.

This is an evidence draft, not a claim that every documented deployment state
has been independently re-run. Review ownership, publication scope, and any
client-data restrictions before making the repository public.

## Why this exists

Legal search needs more than a text answer: users need relevant passages,
source references, bounded uploads, and a service that fails predictably when
the retrieval dependency is unavailable.

## What is demonstrated

- Fastify/TypeScript gateway with strict configuration validation.
- Authenticated `/api/*` proxy boundary that rejects missing `X-API-Key` with
  `401` before contacting the Python service.
- JSON and multipart forwarding with a 12 MiB gateway body limit.
- Bounded upstream timeout and explicit `502`/`503` failure semantics with
  `Retry-After`.
- Request IDs, structured logs, readiness checks, graceful shutdown, and Docker
  packaging.
- Netcup deployment automation with health checks, public smoke tests, image
  rollback tags, and a scheduled external uptime check.
- Existing Qdrant snapshot and isolated restore evidence documented in
  `OLCUM.md`.
- Live gateway deployment and public verification recorded in
  `LIVE-VERIFICATION.md`.

## Engineering decisions

### Keep the AI core and delivery boundary separate

The existing Python retrieval/LLM service remains the domain-heavy core. The
Node.js gateway owns request lifecycle concerns—auth presence, body limits,
timeouts, request IDs, and deployment health—so those concerns can evolve
independently.

### Fail closed at the public boundary

The gateway does not inject a fallback API key. It requires a caller-provided
key and forwards it to the Python service for validation. This preserves the
existing license-key model and avoids turning an internal credential into a
public bypass.

### Make failed deploys recoverable

`deploy.sh` preserves the current API and gateway image tags before rebuilding.
If readiness does not recover within the deployment window, it restores the
previous tags and restarts the compose services. Rollback success still needs
to be exercised on the live VPS before being called verified.

### Operate a hybrid SaaS boundary

The public web/API edge is separated from the AI core: Caddy and the
Node.js/TypeScript gateway handle delivery concerns, while the Python service
and Qdrant remain private runtime dependencies. This is a concrete hybrid
deployment model, even though it is hosted on a VPS rather than AWS/Azure/GCP.

## Evidence

| Claim | Evidence | State |
|---|---|---|
| Gateway builds in strict TypeScript mode | `gateway/tsconfig.json`; `make gateway-build` | Verified |
| Gateway behavior is covered by tests | `gateway/test/server.test.ts`; current run: 6 passed | Verified |
| JSON and multipart bodies are forwarded | gateway integration tests | Verified |
| Missing API keys are rejected | auth regression test | Verified |
| Dependency audit is clean | `npm audit --omit=dev --audit-level=high` | Verified |
| Netcup gateway deployment and public smoke checks | `LIVE-VERIFICATION.md`, `deploy.sh` | Verified on 2026-10-08 |
| Public readiness latency sample | 20 requests, concurrency 5, 0 failures, p95 10.37s | Verified on 2026-10-08; readiness only |
| Public uptime checks are scheduled | `.github/workflows/uptime.yml` | Implemented; GitHub delivery not verified |
| AWS ECS/Fargate design exists | `infra/aws/` | Planned infrastructure; not applied |

## Run locally

```bash
cp gateway/.env.example gateway/.env
cd gateway
npm ci
npm run build
npm test
npm run lint
```

From the repository root, the main verification gate is:

```bash
make verify
```

The Python API additionally requires its documented Python dependencies and
Qdrant configuration from `README.md`; no secrets are included here.

## Current status and limits

The Node.js gateway and delivery controls are implemented and locally verified.
The repository documents a Netcup production stack; live gateway health and
public smoke checks are recorded in `LIVE-VERIFICATION.md`. Alert delivery,
backup freshness, and rollback success still require separate runtime drills.
The AWS Terraform is an intentionally unapplied path for future cloud work;
this draft does not claim AWS production experience.

## Visual proof still needed

- A redacted architecture diagram or the repository's `ARCHITECTURE.md` rendered
  in the project README.
- A deployment screenshot showing gateway/API/Caddy health without exposing
  hostnames, IPs, tokens, or customer data.
- A short terminal capture of `make verify` and the public smoke test.

## Publication gate

- [ ] Ownership and permission confirmed for all repository content
- [ ] Client code, commercial logic, private URLs, and internal IPs reviewed
- [ ] Secrets and customer documents removed
- [ ] Numeric claims reproduced or clearly qualified
- [ ] Clean-environment setup checked
- [ ] Repository visibility change explicitly approved
