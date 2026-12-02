# Senior AI Node.js Engineer — gap closure evidence

This map responds directly to the feedback received for the Senior AI Node.js
Engineer role. It distinguishes reproducible evidence from planned work; it is
not a claim of prior employment experience.

## 1. Production Node.js/TypeScript

### Evidence now available

- Fastify gateway with strict TypeScript configuration and Node 20+ runtime:
  `gateway/src/server.ts`, `gateway/tsconfig.json`.
- Auth boundary, JSON and multipart proxying, body limits, request IDs,
  upstream timeout, `502/503` semantics, retry hints, and graceful shutdown.
- Docker packaging and non-root runtime user: `gateway/Dockerfile`.
- Six automated tests covering health, readiness, auth rejection, JSON body
  forwarding, multipart forwarding, and upstream failure behavior.
- Build, lint, tests, and dependency audit run through `make verify` and CI.

### Honest boundary

This demonstrates a production-oriented Node.js service and its operational
controls. It does not claim years of Node.js employment or replace a larger
history of Node/TypeScript backend ownership.

## 2. Cloud and deployment operations

### Evidence now available

- Containerized deployment to the existing Netcup production VPS:
  `compose.yaml`, `deploy.sh`, `DEPLOY.md`.
- GitHub Actions deploy path with SSH host verification, health gates, public
  smoke tests, latency smoke tests, and image rollback tags.
- Scheduled external uptime check: `.github/workflows/uptime.yml`.
- AWS ECS/Fargate/ECR/ALB Terraform design exists under `infra/aws/`.

### Honest boundary

The AWS Terraform path is not applied because no AWS account is available.
Present this as cloud infrastructure preparation and VPS production operation,
not as AWS production experience.

## 3. AI/RAG production operation

### Evidence now available

- Existing FastAPI/Qdrant RAG core with source-attributed responses and corpus
  search documented in `README.md` and `OLCUM.md`.
- Snapshot and isolated restore evidence for the Qdrant corpus.
- Readiness chain from public Caddy → Node gateway → Python API.
- Explicit limits for uploads, timeouts, failure responses, and health checks.

### Next evidence to collect

- Re-run a dated acceptance/evaluation suite after the gateway deployment.
- Capture latency and error-rate results from the public smoke checks.
- Confirm backup freshness and execute a disposable restore drill on the VPS.

## Suggested recruiter wording

> Since our conversation, I have strengthened LegaFetch with a production-oriented
> Node.js/TypeScript gateway, authenticated proxy boundaries, multipart handling,
> graceful shutdown, Docker packaging, CI/CD, rollback checks, public smoke tests,
> and operational runbooks. The service is deployed through a guarded Docker
> workflow on a production VPS. I have also prepared an AWS ECS/Fargate
> infrastructure path, although I am careful not to describe that as live AWS
> production experience yet.
